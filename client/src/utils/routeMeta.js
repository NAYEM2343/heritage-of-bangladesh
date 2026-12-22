const EXACT_META = {
  '/': {
    title: 'Heritage of Bangladesh — Living Monograph & Digital Cultural Archive',
    description:
      'Explore published heritage sites, architectural monuments, regional crafts, all 64 districts, local guides, and community travel stories across Bangladesh.',
  },
  '/explore': {
    title: 'Heritage Archive',
    description:
      'Search and filter published heritage records across all divisions, districts, and cultural categories of Bangladesh.',
  },
  '/destinations': {
    title: 'Destinations Atlas & District Map',
    description:
      'Interactive 64-district SVG map and directory of published cultural and travel destinations across Bangladesh.',
  },
  '/guides': {
    title: 'Verified Travel Guides',
    description:
      'Browse verified regional heritage travel guides across Bangladesh by division, district, spoken language, and daily rate.',
  },
  '/guides/apply': {
    title: 'Guide Verification Application',
    description: 'Apply to become a verified Heritage of Bangladesh travel guide.',
    noIndex: true,
  },
  '/guides/me': {
    title: 'Manage Guide Profile',
    description: 'Manage your verified travel guide directory profile and specialties.',
    noIndex: true,
  },
  '/marketplace': {
    title: 'Artisan Marketplace',
    description:
      'Browse authentic handmade textiles, pottery, brassware, and regional artisan crafts from verified Bangladeshi sellers.',
  },
  '/marketplace/sell': {
    title: 'Seller Verification Application',
    description: 'Apply to become a verified Heritage of Bangladesh artisan seller.',
    noIndex: true,
  },
  '/marketplace/seller': {
    title: 'Seller Dashboard',
    description: 'Manage your verified artisan shop products and marketplace listings.',
    noIndex: true,
  },
  '/marketplace/seller/products/new': {
    title: 'New Marketplace Product',
    description: 'Create a new artisan product listing.',
    noIndex: true,
  },
  '/marketplace/seller/orders': {
    title: 'Seller Orders',
    description: 'Manage incoming customer orders containing your products.',
    noIndex: true,
  },
  '/community': {
    title: 'Community Discussions & Travel Stories',
    description:
      'Read and share district travel notes, architectural observations, and cultural discussions across Bangladesh.',
  },
  '/login': {
    title: 'Sign In',
    description: 'Sign in to your Heritage of Bangladesh account.',
    noIndex: true,
  },
  '/register': {
    title: 'Create Account',
    description: 'Create a Heritage of Bangladesh traveler account.',
    noIndex: true,
  },
  '/profile': {
    title: 'My Profile',
    description: 'Manage your account identity, roles, and workspace shortcuts.',
    noIndex: true,
  },
  '/profile/visited': {
    title: '64-District Travel Passport',
    description: 'Track the districts of Bangladesh you have visited across all 8 divisions.',
    noIndex: true,
  },
  '/cart': {
    title: 'Shopping Cart',
    description: 'Review artisan products in your Heritage of Bangladesh cart.',
    noIndex: true,
  },
  '/checkout': {
    title: 'Checkout',
    description: 'Confirm your shipping address and place your marketplace order.',
    noIndex: true,
  },
  '/orders': {
    title: 'My Orders',
    description: 'View your Heritage of Bangladesh marketplace order history.',
    noIndex: true,
  },
  '/admin': {
    title: 'Admin Workspace Overview',
    description: 'Heritage of Bangladesh administration workspace.',
    noIndex: true,
  },
  '/admin/heritage': {
    title: 'Admin Heritage Records',
    description: 'Create, edit, publish, and archive heritage records across Bangladesh.',
    noIndex: true,
  },
  '/admin/sellers': {
    title: 'Admin Seller Review',
    description: 'Review marketplace seller verification applications.',
    noIndex: true,
  },
  '/admin/orders': {
    title: 'Admin Orders',
    description: 'Manage marketplace orders across the platform.',
    noIndex: true,
  },
  '/admin/guides': {
    title: 'Admin Guide Review',
    description: 'Review regional guide verification applications.',
    noIndex: true,
  },
  '/admin/community': {
    title: 'Admin Community Moderation',
    description: 'Moderate community discussions and review content reports.',
    noIndex: true,
  },
};

export function resolveRouteMeta(rawPathname) {
  const pathname =
    typeof rawPathname === 'string' && rawPathname.length > 1
      ? rawPathname.replace(/\/+$/, '')
      : rawPathname || '/';

  if (Object.prototype.hasOwnProperty.call(EXACT_META, pathname)) {
    return EXACT_META[pathname];
  }

  if (pathname.startsWith('/heritage/')) {
    return {
      title: 'Heritage Entry',
      description: 'Published cultural heritage record in Heritage of Bangladesh.',
    };
  }
  if (pathname.startsWith('/discover/')) {
    return {
      title: 'Division Heritage Overview',
      description: 'Regional heritage overview, districts, and published sites.',
    };
  }
  if (pathname.startsWith('/destinations/')) {
    return {
      title: 'Destination Detail',
      description: 'Published destination overview, location, and linked heritage sites.',
    };
  }
  if (pathname.startsWith('/guides/')) {
    return {
      title: 'Verified Guide Profile',
      description: 'Verified regional heritage guide biography, languages, and expertise.',
    };
  }
  if (pathname.startsWith('/marketplace/seller/')) {
    return {
      title: 'Seller Workspace',
      description: 'Seller product and order management workspace.',
      noIndex: true,
    };
  }
  if (pathname.startsWith('/marketplace/')) {
    return {
      title: 'Artisan Product Detail',
      description: 'Verified artisan-crafted listing in the Heritage of Bangladesh marketplace.',
    };
  }
  if (pathname.startsWith('/community/members/')) {
    return {
      title: 'Community Member Profile',
      description: 'Public member profile and published travel discussions.',
    };
  }
  if (pathname.startsWith('/community/')) {
    return {
      title: 'Community Discussion',
      description: 'Community travel story and regional heritage discussion thread.',
    };
  }
  if (pathname.startsWith('/orders/') || pathname.startsWith('/admin/')) {
    return {
      title: pathname.startsWith('/admin/')
        ? 'Admin Workspace'
        : 'Order Details',
      description: 'Protected workspace in Heritage of Bangladesh.',
      noIndex: true,
    };
  }

  return {
    title: 'Page Not Found',
    description: 'The requested page could not be found in Heritage of Bangladesh.',
    noIndex: true,
  };
}
