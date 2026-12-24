"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  CalendarDays,
  Package,
  ShoppingBag,
  Store,
  Boxes,
  Megaphone,
  Library,
  Code2,
  ChevronRight,
  type LucideIcon,
} from "lucide-react"

import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"

const dashboardItem = {
  title: "Dashboard",
  url: "/dashboard",
  icon: LayoutDashboard,
  tourId: "side-dashboard",
}
const eventsItem = {
  title: "Events",
  url: "/dashboard/events",
  icon: CalendarDays,
  tourId: "side-events",
}

const productChildren: {
  title: string
  url: string
  icon: LucideIcon
  tourId?: string
}[] = [
  { title: "Storefronts", url: "/dashboard/storefronts", icon: Store },
  { title: "Orders", url: "/dashboard/orders", icon: ShoppingBag },
  { title: "Inventory", url: "/inventory", icon: Boxes, tourId: "side-inventory" },
  { title: "Catalog", url: "/dashboard/catalog", icon: Library },
]

const adsItem = { title: "Ads", url: "/dashboard/ads", icon: Megaphone, tourId: "side-ads" }
const developerItem = { title: "Developer", url: "/dashboard/developer", icon: Code2 }

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  const productsSectionActive =
    pathname.startsWith("/dashboard/products") ||
    pathname.startsWith("/dashboard/storefronts") ||
    pathname.startsWith("/dashboard/orders") ||
    pathname === "/inventory" ||
    pathname.startsWith("/inventory/") ||
    pathname.startsWith("/dashboard/catalog")
  const [productsOpen, setProductsOpen] = React.useState(productsSectionActive)

  React.useEffect(() => {
    if (productsSectionActive) setProductsOpen(true)
  }, [productsSectionActive])

  const isActive = (url: string) =>
    url === "/dashboard" ? pathname === url : pathname.startsWith(url)

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/dashboard">
                <Image
                  src="https://res.cloudinary.com/dsmc6vtpt/image/upload/v1768827902/omniflow_monogram_blue_segmsg.png"
                  alt="OmniFlow85"
                  width={28}
                  height={28}
                  className="size-7"
                />
                <span className="text-base font-semibold">OmniFlow85</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem data-tour-id={dashboardItem.tourId}>
                <SidebarMenuButton
                  asChild
                  tooltip={dashboardItem.title}
                  isActive={isActive(dashboardItem.url)}
                >
                  <Link href={dashboardItem.url}>
                    <LayoutDashboard />
                    <span>{dashboardItem.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem data-tour-id="side-products">
                <SidebarMenuButton
                  asChild
                  tooltip="Products"
                  isActive={productsSectionActive}
                  className="pr-8"
                >
                  <Link href="/dashboard/products">
                    <Package />
                    <span>Products</span>
                  </Link>
                </SidebarMenuButton>
                <SidebarMenuAction
                  aria-label={productsOpen ? "Hide product links" : "Show product links"}
                  aria-expanded={productsOpen}
                  onClick={() => setProductsOpen((open) => !open)}
                >
                  <ChevronRight className={productsOpen ? "rotate-90 transition-transform" : "transition-transform"} />
                </SidebarMenuAction>
                {productsOpen && (
                  <SidebarMenuSub>
                    {productChildren.map((item) => {
                      const Icon = item.icon
                      return (
                        <SidebarMenuSubItem key={item.title}>
                          <SidebarMenuSubButton asChild isActive={isActive(item.url)}>
                            <Link
                              href={item.url}
                              {...(item.tourId
                                ? { "data-tour-id": item.tourId }
                                : {})}
                            >
                              <Icon />
                              <span>{item.title}</span>
                            </Link>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      )
                    })}
                  </SidebarMenuSub>
                )}
              </SidebarMenuItem>

              <SidebarMenuItem data-tour-id={eventsItem.tourId}>
                <SidebarMenuButton
                  asChild
                  tooltip={eventsItem.title}
                  isActive={isActive(eventsItem.url)}
                >
                  <Link href={eventsItem.url}>
                    <CalendarDays />
                    <span>{eventsItem.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem data-tour-id={adsItem.tourId}>
                <SidebarMenuButton asChild tooltip={adsItem.title} isActive={isActive(adsItem.url)}>
                  <Link href={adsItem.url}>
                    <Megaphone />
                    <span>{adsItem.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>

              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip={developerItem.title}
                  isActive={isActive(developerItem.url)}
                >
                  <Link href={developerItem.url}>
                    <Code2 />
                    <span>{developerItem.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
