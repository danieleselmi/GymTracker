import { Nav } from '@/components/nav'

export const dynamic = 'force-dynamic'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      <Nav />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
