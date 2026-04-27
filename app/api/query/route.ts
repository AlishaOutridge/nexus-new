import { NextResponse, type NextRequest } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'

type Body = { query?: string; userId?: string }

export async function POST(request: NextRequest) {
  let body: Body
  try { body = (await request.json()) as Body }
  catch { return NextResponse.json({ error: 'invalid json' }, { status: 400 }) }

  const query = (body.query ?? '').trim()
  if (!query) return NextResponse.json({ error: 'missing query' }, { status: 400 })

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data: contacts, error } = await supabase
    .from('contacts')
    .select('id,name,personal_email,work_email,phone,company,title,tag,source,introduced_by,last_touchpoint_date,last_touchpoint_note')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const list = contacts ?? []
  if (list.length === 0) return NextResponse.json({ contactIds: [], strong: [] })

  const key = process.env.ANTHROPIC_API_KEY
  if (!key || key === 'placeholder') {
    // Local fallback: naive keyword match so the UI still works without an API key.
    const q = query.toLowerCase()
    const terms = q.split(/\s+/).filter(t => t.length > 2)
    const scored = list.map(c => {
      const hay = [c.name, c.company, c.title, c.tag, c.source, c.last_touchpoint_note]
        .filter(Boolean).join(' ').toLowerCase()
      const hits = terms.filter(t => hay.includes(t)).length
      return { id: c.id as string, score: hits }
    }).filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
    const contactIds = scored.map(s => s.id)
    const strong = scored.filter(s => s.score >= 2).map(s => s.id)
    return NextResponse.json({ contactIds, strong })
  }

  const client = new Anthropic({ apiKey: key })

  const sys = `You help a user filter their personal CRM with a plain-English query.
You receive the full list of contacts as JSON and the user's query.
Return ONLY the contacts that genuinely match, ordered best-first.
Mark a contact as "strong" when the match is unambiguous.
Respond with a single JSON object, no prose, no code fences, shaped exactly like:
{ "contactIds": ["id1", "id2"], "strong": ["id1"] }
Both arrays contain only ids from the provided list. "strong" is a subset of "contactIds".
If nothing matches, return empty arrays.`

  const userMsg = `Query: ${query}

Contacts (JSON):
${JSON.stringify(list)}`

  try {
    const resp = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: sys,
      messages: [{ role: 'user', content: userMsg }],
    })
    const text = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map(b => b.text)
      .join('')
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) return NextResponse.json({ contactIds: [], strong: [] })
    const parsed = JSON.parse(match[0]) as { contactIds?: string[]; strong?: string[] }
    const validIds = new Set(list.map(c => c.id as string))
    const contactIds = (parsed.contactIds ?? []).filter(id => validIds.has(id))
    const strongSet = new Set((parsed.strong ?? []).filter(id => validIds.has(id)))
    const strong = contactIds.filter(id => strongSet.has(id))
    return NextResponse.json({ contactIds, strong })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 })
  }
}
