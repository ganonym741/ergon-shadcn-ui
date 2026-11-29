export const headerItems = [
  {
    id: 'products',
    label: 'Products',
    groups: [
      {
        id: 'create',
        label: 'Create',
        links: [
          {
            id: 'builder',
            label: 'Page builder',
            href: '/builder',
            description: 'Turn a starting point into something your own.',
            icon: 'layout',
            badge: 'Popular',
          },
          {
            id: 'portfolio',
            label: 'Portfolio',
            href: '/portfolio',
            description: 'A considered home for your best work.',
            icon: 'folder',
          },
        ],
      },
      {
        id: 'improve',
        label: 'Improve',
        links: [
          {
            id: 'review',
            label: 'Design review',
            href: '/review',
            description: 'Find the small changes that make a difference.',
            icon: 'sparkles',
          },
          {
            id: 'analytics',
            label: 'Analytics',
            href: '/analytics',
            description: 'Understand what connects with your audience.',
            icon: 'chart',
          },
        ],
      },
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    groups: [
      {
        id: 'learn',
        label: 'Learn',
        links: [
          {
            id: 'guides',
            label: 'Guides',
            href: '/guides',
            description: 'A little guidance for the next step.',
            icon: 'book',
          },
          {
            id: 'examples',
            label: 'Examples',
            href: '/examples',
            description: 'See how good ideas come together.',
            icon: 'layout',
          },
          {
            id: 'community',
            label: 'Community',
            href: '/community',
            description: 'Learn and share with people who care.',
            icon: 'users',
          },
        ],
      },
    ],
  },
  { id: 'pricing', label: 'Pricing', href: '/pricing', active: false },
]
export const headerLanguages = [
  { value: 'en', label: 'English' },
  { value: 'id', label: 'Indonesia' },
  { value: 'ja', label: '日本語' },
]
