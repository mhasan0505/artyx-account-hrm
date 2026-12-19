'use client'

import React, { useState, useMemo, useEffect, useCallback } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { ChevronDown, ChevronRight, ChevronsLeft } from 'lucide-react'
import { useSession } from 'next-auth/react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { getNavDataForRole, type NavItem } from './nav-data'

const STORAGE_KEY = 'artyx_sidebar_sections_v1'

function getSavedSectionStates(): Record<string, boolean> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return {}
}

function persistSectionStates(states: Record<string, boolean>) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(states))
  } catch {}
}

function CollapsedRouteTooltip({
  item,
  isActive,
  isCollapsed,
  children,
}: {
  item: NavItem
  isActive: boolean
  isCollapsed: boolean
  children: React.ReactNode
}) {
  if (!isCollapsed) return <>{children}</>

  return (
    <Tooltip delayDuration={800}>
      <TooltipTrigger asChild>
        <div className="w-full flex justify-center">{children}</div>
      </TooltipTrigger>
      <TooltipContent
        side="right"
        sideOffset={10}
        className="z-50 inline-flex items-center gap-2 rounded-lg border border-border bg-popover px-3 py-1.5 text-xs font-medium text-popover-foreground shadow-sm dark:shadow-none"
      >
        <span className={cn('font-medium', isActive ? 'text-primary' : 'text-foreground')}>
          {item.title}
        </span>
      </TooltipContent>
    </Tooltip>
  )
}

function NavItemLink({
  item,
  isActive,
  onNavigate,
}: {
  item: NavItem
  isActive: boolean
  onNavigate?: () => void
}) {
  const reduce = useReducedMotion()

  return (
    <Link
      href={item.url}
      onClick={onNavigate}
      aria-label={item.title}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group/link relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-[background-color,color,transform] duration-150 ease-out active:translate-y-px',
        'group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:mx-auto',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:transition-none',
        isActive
          ? 'text-primary font-semibold'
          : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
      )}
    >
      {/* Active Cobalt Surface + Hairline Accent Bar */}
      {isActive && (
        <motion.div
          layoutId="sidebar-active-indicator"
          className="absolute inset-0 rounded-lg bg-primary/10 border border-primary/20 -z-10"
          transition={
            reduce
              ? { duration: 0 }
              : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
          }
        >
          <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-full bg-primary" />
        </motion.div>
      )}

      <span
        className={cn(
          'size-4 shrink-0 flex items-center justify-center [&_svg]:size-4 transition-colors duration-150',
          isActive
            ? 'text-primary'
            : 'text-muted-foreground group-hover/link:text-foreground'
        )}
      >
        {item.icon}
      </span>

      <span className="flex-1 truncate group-data-[collapsible=icon]:hidden">
        {item.title}
      </span>

      {item.isPrimary && (
        <span className="rounded-md bg-primary/12 text-primary px-1.5 py-0.5 text-[11px] font-medium leading-none group-data-[collapsible=icon]:hidden">
          New
        </span>
      )}
    </Link>
  )
}

function NavDropdownItem({
  item,
  pathname,
  isCollapsed,
  onNavigate,
}: {
  item: NavItem
  pathname: string
  isCollapsed: boolean
  onNavigate?: () => void
}) {
  const hasActiveChild = useMemo(() => {
    if (!item.subItems?.length || !pathname) return false
    return item.subItems.some(sub => {
      if (!sub.url || sub.url === '#') return false
      const cleanSubUrl = sub.url.split('?')[0].split('#')[0]
      return (
        pathname === cleanSubUrl ||
        (cleanSubUrl !== '/' && pathname.startsWith(`${cleanSubUrl}/`))
      )
    })
  }, [item.subItems, pathname])

  const [isOpen, setIsOpen] = useState(hasActiveChild)

  useEffect(() => {
    if (hasActiveChild) setIsOpen(true)
  }, [hasActiveChild])

  if (isCollapsed) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={cn(
              'relative flex size-9 items-center justify-center rounded-lg p-0 transition-[background-color,color,transform] duration-150 cursor-pointer active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:transition-none mx-auto',
              hasActiveChild
                ? 'bg-primary/10 border border-primary/25 text-primary font-semibold'
                : 'bg-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground'
            )}
            title={item.title}
            aria-label={item.title}
          >
            <span
              className={cn(
                'size-4 shrink-0 flex items-center justify-center [&_svg]:size-4',
                hasActiveChild ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              {item.icon}
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="right"
          sideOffset={10}
          className="w-56 p-1.5 border border-border bg-popover text-popover-foreground rounded-xl shadow-md dark:shadow-none"
        >
          <DropdownMenuLabel className="px-2.5 py-2 text-xs font-medium flex items-center gap-2">
            <span className="size-4 text-primary shrink-0 [&_svg]:size-4">
              {item.icon}
            </span>
            <span className="truncate text-foreground font-semibold">{item.title}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="my-1 border-border" />
          <div className="max-h-64 overflow-y-auto flex flex-col gap-0.5">
            {item.subItems?.map(sub => {
              const cleanSubUrl = sub.url.split('?')[0].split('#')[0]
              const isSubActive =
                pathname === cleanSubUrl ||
                (cleanSubUrl !== '/' && pathname.startsWith(`${cleanSubUrl}/`))
              return (
                <DropdownMenuItem
                  key={sub.url}
                  asChild
                  className="cursor-pointer focus:bg-muted focus:text-foreground rounded-lg"
                >
                  <Link
                    href={sub.url}
                    onClick={onNavigate}
                    className={cn(
                      'flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors duration-150',
                      isSubActive
                        ? 'bg-primary/10 text-primary font-semibold border border-primary/20'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span className="truncate">{sub.title}</span>
                  </Link>
                </DropdownMenuItem>
              )
            })}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <div className="flex flex-col w-full relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'group/btn relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-[background-color,color,transform] duration-150 cursor-pointer active:translate-y-px',
          hasActiveChild
            ? 'text-primary font-semibold'
            : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
        )}
      >
        <span
          className={cn(
            'size-4 shrink-0 flex items-center justify-center [&_svg]:size-4 transition-colors duration-150',
            hasActiveChild ? 'text-primary' : 'text-muted-foreground group-hover/btn:text-foreground'
          )}
        >
          {item.icon}
        </span>
        <span className="flex-1 text-left truncate">{item.title}</span>
        <ChevronRight
          className={cn(
            'size-3.5 text-muted-foreground transition-transform duration-200 ease-out shrink-0 ml-1',
            isOpen && 'rotate-90 text-primary'
          )}
        />
      </button>

      {item.subItems && item.subItems.length > 0 && (
        <div
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
            isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
          )}
        >
          <div className="overflow-hidden">
            <div className="border-l border-border ml-4 pl-3 space-y-0.5 my-1">
              {item.subItems.map(sub => {
                const cleanSubUrl = sub.url.split('?')[0].split('#')[0]
                const isSubActive =
                  pathname === cleanSubUrl ||
                  (cleanSubUrl !== '/' && pathname.startsWith(`${cleanSubUrl}/`))

                return (
                  <Link
                    key={sub.url}
                    href={sub.url}
                    onClick={onNavigate}
                    className={cn(
                      'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-[background-color,color] duration-150',
                      isSubActive
                        ? 'text-primary font-semibold bg-primary/10'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                    )}
                  >
                    <span className="truncate">{sub.title}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function AppSidebar({
  className,
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const { state, isMobile, toggleSidebar } = useSidebar()
  const isCollapsed = state === 'collapsed' && !isMobile

  const role = session?.user?.role ?? 'CASHIER'
  const roleNavData = useMemo(
    () => getNavDataForRole(role, session?.user),
    [role, session?.user]
  )

  const flatItems = useMemo(() => {
    const list: {
      item: { title: string; url: string }
      sectionTitle: string
    }[] = []
    roleNavData.forEach(section => {
      section.items.forEach(item => {
        list.push({
          item: { title: item.title, url: item.url },
          sectionTitle: section.title,
        })
        if (item.subItems?.length) {
          item.subItems.forEach(sub => {
            list.push({
              item: { title: sub.title, url: sub.url },
              sectionTitle: section.title,
            })
          })
        }
      })
    })
    return list
  }, [roleNavData])

  const activeMatch = useMemo(() => {
    if (!pathname) return null
    const matches = flatItems.filter(({ item }) => {
      if (!item.url || item.url === '#') return false
      const cleanItemUrl = item.url.split('?')[0].split('#')[0]
      if (!cleanItemUrl) return false
      if (pathname === cleanItemUrl) return true
      if (cleanItemUrl !== '/' && pathname.startsWith(`${cleanItemUrl}/`)) return true
      return false
    })

    if (matches.length === 0) return null
    matches.sort((a, b) => b.item.url.length - a.item.url.length)
    return matches[0]
  }, [pathname, flatItems])

  const activeUrl = activeMatch?.item.url
  const activeSectionTitle = activeMatch?.sectionTitle

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const saved = getSavedSectionStates()
    setOpenSections(saved)
  }, [])

  useEffect(() => {
    if (activeSectionTitle) {
      setOpenSections(prev => {
        if (prev[activeSectionTitle] === false) {
          const next = { ...prev, [activeSectionTitle]: true }
          persistSectionStates(next)
          return next
        }
        return prev
      })
    }
  }, [activeSectionTitle])

  const toggleSection = useCallback((title: string) => {
    setOpenSections(prev => {
      const current = prev[title] ?? true
      const next = { ...prev, [title]: !current }
      persistSectionStates(next)
      return next
    })
  }, [])

  const handleNavigate = useCallback(() => {
    if (isMobile) {
      toggleSidebar()
    }
  }, [isMobile, toggleSidebar])

  return (
    <TooltipProvider delayDuration={800}>
      <Sidebar
        collapsible="icon"
        {...props}
        className={cn(
          'bg-sidebar border-r border-sidebar-border text-sidebar-foreground print:hidden',
          className
        )}
      >
        {/* Header: Artyx Digital Cobalt Mark & Collapse Button */}
        <SidebarHeader className="min-h-16 h-16 justify-center border-b border-sidebar-border px-3 group-data-[collapsible=icon]:px-2 bg-sidebar shrink-0">
          <div className="flex w-full items-center justify-between group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-1.5">
            <Link
              href="/"
              onClick={handleNavigate}
              aria-label="Artyx Digital home"
              className="flex items-center gap-2.5 rounded-lg py-1 transition-opacity duration-150 hover:opacity-90 min-w-0"
            >
              <div className="size-9 rounded-lg border border-border bg-card flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
                <Image
                  src="/logo-mark.png"
                  alt=""
                  width={28}
                  height={28}
                  priority
                  className="size-full object-contain"
                />
              </div>
              <div
                className={cn(
                  'flex flex-col min-w-0',
                  'group-data-[collapsible=icon]:w-0 group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:hidden'
                )}
              >
                <span className="text-[15px] font-semibold tracking-tight text-foreground font-sans truncate leading-tight">
                  Artyx Digital
                </span>
                <span className="text-[11px] font-medium text-muted-foreground leading-tight mt-0.5">
                  Agency ERP
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={e => {
                e.preventDefault()
                e.stopPropagation()
                toggleSidebar()
              }}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="size-7 rounded-lg bg-card hover:bg-muted text-muted-foreground hover:text-foreground border border-border flex items-center justify-center transition-[background-color,color,transform] duration-150 active:translate-y-px cursor-pointer shrink-0"
            >
              <ChevronsLeft
                className={cn(
                  'size-3.5 transition-transform duration-200 ease-out',
                  isCollapsed ? 'rotate-180' : 'rotate-0'
                )}
              />
            </button>
          </div>
        </SidebarHeader>

        {/* Content: Navigation Sections */}
        <SidebarContent className="px-2 py-2.5 group-data-[collapsible=icon]:px-1 bg-sidebar">
          {roleNavData.map(section => {
            const isSectionOpen = openSections[section.title] ?? true

            return (
              <SidebarGroup
                key={section.title}
                className="p-0 group-data-[collapsible=icon]:p-0 my-1 first:mt-0 bg-sidebar"
              >
                <div className="group-data-[collapsible=icon]:hidden px-2 pt-2.5 pb-1">
                  <button
                    type="button"
                    onClick={() => toggleSection(section.title)}
                    className="group/sec flex w-full items-center justify-between text-left rounded-md py-1 px-1 transition-colors duration-150 hover:text-foreground cursor-pointer select-none"
                    aria-expanded={isSectionOpen}
                  >
                    <span className="text-xs font-medium text-muted-foreground group-hover/sec:text-foreground truncate">
                      {section.title}
                    </span>
                    <ChevronDown
                      className={cn(
                        'size-3.5 text-muted-foreground/75 group-hover/sec:text-foreground transition-transform duration-200 ease-out shrink-0 ml-1',
                        isSectionOpen ? 'rotate-0' : '-rotate-90'
                      )}
                    />
                  </button>
                </div>

                <div
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
                    isCollapsed || isSectionOpen
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                  )}
                >
                  <div className="overflow-hidden">
                    <SidebarGroupContent className="bg-sidebar">
                      <ul className="flex flex-col gap-0.5 group-data-[collapsible=icon]:items-center">
                        {section.items.map(item => {
                          if (item.subItems?.length) {
                            return (
                              <li key={item.title} className="w-full">
                                <NavDropdownItem
                                  item={item}
                                  pathname={pathname}
                                  isCollapsed={isCollapsed}
                                  onNavigate={handleNavigate}
                                />
                              </li>
                            )
                          }

                          const isActive = activeUrl === item.url

                          return (
                            <li key={item.title} className="w-full">
                              <CollapsedRouteTooltip
                                item={item}
                                isActive={isActive}
                                isCollapsed={isCollapsed}
                              >
                                <NavItemLink
                                  item={item}
                                  isActive={isActive}
                                  onNavigate={handleNavigate}
                                />
                              </CollapsedRouteTooltip>
                            </li>
                          )
                        })}
                      </ul>
                    </SidebarGroupContent>
                  </div>
                </div>
              </SidebarGroup>
            )
          })}
        </SidebarContent>

        {/* Footer: Quiet Brand Anchor */}
        <SidebarFooter className="border-t border-sidebar-border p-3 group-data-[collapsible=icon]:p-2 bg-sidebar shrink-0">
          <div className="rounded-lg border border-border bg-card px-2.5 py-2 text-xs leading-tight text-muted-foreground group-data-[collapsible=icon]:hidden flex items-center justify-between">
            <span className="font-medium text-foreground">Artyx Office</span>
            <a
              href="https://www.artyx.digital"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline"
            >
              artyx.digital
            </a>
          </div>

          <div className="hidden items-center justify-center group-data-[collapsible=icon]:flex">
            <Tooltip delayDuration={800}>
              <TooltipTrigger asChild>
                <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-card p-1.5">
                  <Image
                    src="/logo-mark.png"
                    alt="Artyx Digital"
                    width={20}
                    height={20}
                    className="size-full object-contain"
                  />
                </span>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                sideOffset={10}
                className="z-50 rounded-lg border border-border bg-popover px-3 py-1.5 text-xs font-medium text-popover-foreground shadow-sm dark:shadow-none"
              >
                Artyx Digital ERP
              </TooltipContent>
            </Tooltip>
          </div>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>
    </TooltipProvider>
  )
}
