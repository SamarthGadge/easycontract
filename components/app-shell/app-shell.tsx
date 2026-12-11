'use client'

import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import { SiteHeader } from '@/components/site-header'
import { AppSidebar } from './app-sidebar'
import { AppTopbar } from './app-topbar'
import { isAppRoute } from './nav-items'

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  if (!isAppRoute(pathname)) {
    return (
      <MotionConfig reducedMotion="user">
        <SiteHeader />
        {children}
      </MotionConfig>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh">
        <AppSidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppTopbar onOpenMenu={() => setMobileOpen(true)} />
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-w-0 flex-1 flex-col"
          >
            {children}
          </motion.div>
        </div>
      </div>
    </MotionConfig>
  )
}
