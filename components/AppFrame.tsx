import BottomNav from './BottomNav'

export default function AppFrame({
  children,
  showNav = true,
}: {
  children: React.ReactNode
  showNav?: boolean
}) {
  return (
    <div className="min-h-screen bg-white">
      <div className="app-frame" style={{ paddingBottom: showNav ? 82 : 0 }}>
        {children}
      </div>
      {showNav && <BottomNav />}
    </div>
  )
}
