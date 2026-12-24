export interface NavigationItem {
  label: string
  link: string
}

export interface NavigationSection {
  title: string
  items: NavigationItem[]
}

export interface MenuConfig {
  menuSections: NavigationSection[];
  dropdownMenuSections: NavigationSection[];
}

export const MENU_CONFIGS: Record<string, MenuConfig> = {
    student: {
        menuSections: [
            {
                title: '',
                items: [
                    { label: 'Dashboard', link: '/uhb/student' },
                    { label: 'Book a Room', link: '/uhb/student/booking' },
                    { label: 'My Applications', link: '/uhb/student/application-details' }
                ]
            }
        ],
        dropdownMenuSections: [
            {
                title: '',
                items: [
                    { label: 'My account', link: '/uhb/student/my-account' },
                ]
            }
        ]
    },
    housekeeper: {
        menuSections: [
            {
                title: '',
                items: [
                    { label: 'Dashboard', link: '/uhb/housekeeper' },
                    { label: 'Successful Applications', link: '/uhb/housekeeper/successful-applications' },
                ]
            }
        ],
        dropdownMenuSections: [
            {
                title: '',
                items: [
                    { label: 'My account', link: '/uhb/housekeeper/my-account' }
                ]
            }
        ]
    },
    matron: {
        menuSections: [
            {
                title: '',
                items: [
                    { label: 'Dashboard', link: '/uhb/matron' },
                    { label: 'Allocated Rooms', link: '/uhb/matron/allocated-rooms' },
                ]
            }
        ],
        dropdownMenuSections: [
            {
                title: '',
                items: [
                    { label: 'My account', link: '/uhb/matron/my-account' },
                ]
            }
        ]
    },
    admin: {
        menuSections: [
            {
                title: '',
                items: [
                    { label: 'Hostels and rooms', link: '/uhb/admin' },
                    { label: 'Users and roles', link: '/uhb/admin/change-user-role' },
                ]
            }
        ],
        dropdownMenuSections: [
            {
                title: '',
                items: [
                    { label: 'My account', link: '/uhb/admin/my-account' },
                ]
            }
        ]
    }
}