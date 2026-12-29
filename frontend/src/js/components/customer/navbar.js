const iconButton = 'inline-flex items-center justify-center w-10 h-10 rounded-full text-dark-brown hover:bg-warm-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change';
const navLink = 'font-body text-label-lg text-on-surface-muted hover:text-dark-brown transition-colors duration-state-change ease-state-change py-gutter-xs';
const mobileRow = 'w-full inline-flex items-center gap-gutter-sm rounded-md px-gutter-md py-gutter-md font-body text-body-md text-dark-brown hover:bg-warm-beige';

const navbarMarkup = `<header class="fixed top-0 left-0 right-0 z-50 w-full border-b border-transparent">
  <div class="max-w-7xl mx-auto px-page-margin sm:px-gutter-xl">
    <div class="flex items-center justify-between h-20">
      <a href="/" class="flex items-baseline gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm" aria-label="Skinora home">
        <span class="font-headline text-headline-md text-dark-brown tracking-tight">Skinora</span>
        <span class="w-1.5 h-1.5 rounded-full bg-clay" aria-hidden="true"></span>
      </a>

      <nav aria-label="Primary" class="hidden md:flex items-center gap-gutter-xl">
        <a href="/" data-nav-link="home" class="${navLink}">Home</a>
        <a href="/pages/customer/shop.html" data-nav-link="shop" class="${navLink}">Shop</a>
        <a href="/#about-skinora" class="${navLink}">Our Story</a>
        <a href="/pages/customer/my-orders.html" data-nav-link="orders" class="hidden lg:inline-flex ${navLink}">My Orders</a>
      </nav>

      <div class="flex items-center gap-gutter-xs sm:gap-gutter-sm">
        <a href="/pages/customer/shop.html" aria-label="Search products" class="hidden md:inline-flex ${iconButton}">
          <span class="material-symbols-outlined icon-light text-headline-sm" aria-hidden="true">search</span>
        </a>

        <div class="relative hidden md:block" id="account-menu-wrap">
          <button type="button" id="account-menu-toggle" aria-label="My account" aria-expanded="false" aria-controls="account-menu" class="${iconButton}">
            <span class="material-symbols-outlined icon-light text-headline-sm" aria-hidden="true">person</span>
          </button>
          <div id="account-menu" class="hidden absolute right-0 top-full mt-3 w-56 rounded-md border border-outline-variant bg-surface-bright p-gutter-sm shadow-xl shadow-dark-brown/5" role="menu" aria-labelledby="account-menu-toggle">
            <a href="/pages/customer/my-orders.html" role="menuitem" class="block rounded-sm px-gutter-md py-gutter-sm font-body text-body-md text-dark-brown hover:bg-warm-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">My Orders</a>
            <a href="/pages/customer/my-profile.html" role="menuitem" class="block rounded-sm px-gutter-md py-gutter-sm font-body text-body-md text-dark-brown hover:bg-warm-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">My Profile</a>
            <a href="/pages/customer/login.html" role="menuitem" class="block rounded-sm px-gutter-md py-gutter-sm font-body text-body-md text-dark-brown hover:bg-warm-beige focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Sign In</a>
          </div>
        </div>

        <a href="/pages/customer/wishlist.html" id="nav-wishlist-btn" aria-label="Wishlist" class="hidden md:inline-flex relative ${iconButton}">
          <span class="material-symbols-outlined icon-light text-headline-sm" aria-hidden="true">favorite</span>
          <span id="wishlist-count" class="hidden absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-clay text-dark-brown font-body text-[10px] font-semibold flex items-center justify-center tabular-nums">0</span>
        </a>

        <a href="/pages/customer/cart.html" id="nav-cart-btn" aria-label="Shopping cart" class="relative ${iconButton}">
          <span class="material-symbols-outlined icon-light text-headline-sm" aria-hidden="true">shopping_bag</span>
          <span id="cart-count" class="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-dark-brown text-cream font-body text-[10px] font-semibold flex items-center justify-center tabular-nums">0</span>
        </a>

        <button type="button" id="mobile-menu-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-menu-drawer" class="md:hidden ${iconButton}">
          <span id="mobile-menu-icon" class="material-symbols-outlined icon-light text-headline-sm" aria-hidden="true">menu</span>
        </button>
      </div>
    </div>
  </div>

  <div id="mobile-menu-drawer" class="hidden md:hidden bg-cream border-t border-outline-variant h-[calc(100dvh-5rem)] overflow-y-auto">
    <nav aria-label="Mobile navigation" class="px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div class="flex flex-col">
        <a href="/" data-nav-link="home" class="mobile-nav-link font-headline text-headline-lg-mobile text-on-surface-muted py-gutter-xs">Home</a>
        <a href="/pages/customer/shop.html" data-nav-link="shop" class="mobile-nav-link font-headline text-headline-lg-mobile text-on-surface-muted hover:text-dark-brown py-gutter-xs">Shop</a>
        <a href="/#about-skinora" class="mobile-nav-link font-headline text-headline-lg-mobile text-on-surface-muted hover:text-dark-brown py-gutter-xs">Our Story</a>
      </div>
      <div class="border-t border-outline-variant pt-gutter-md flex flex-col items-stretch gap-1">
        <a href="/pages/customer/login.html" class="${mobileRow}">
          <span class="material-symbols-outlined icon-light text-title-md" aria-hidden="true">person</span>
          <span>Account / Sign In</span>
        </a>
        <a href="/pages/customer/my-orders.html" class="mobile-nav-link ${mobileRow}">
          <span class="material-symbols-outlined icon-light text-title-md" aria-hidden="true">receipt_long</span>
          <span>My Orders</span>
        </a>
        <a href="/pages/customer/cart.html" class="${mobileRow} justify-between">
          <span class="inline-flex items-center gap-gutter-sm"><span class="material-symbols-outlined icon-light text-title-md" aria-hidden="true">shopping_bag</span><span>Shopping Bag</span></span>
          <span id="mobile-cart-count" class="min-w-5 h-5 px-1 rounded-full bg-dark-brown text-cream font-body text-label-sm flex items-center justify-center tabular-nums">0</span>
        </a>
        <a href="/pages/customer/wishlist.html" class="${mobileRow} justify-between">
          <span class="inline-flex items-center gap-gutter-sm"><span class="material-symbols-outlined icon-light text-title-md" aria-hidden="true">favorite</span><span>Wishlist</span></span>
          <span id="mobile-wishlist-count" class="hidden min-w-5 h-5 px-1 rounded-full bg-clay text-dark-brown font-body text-label-sm flex items-center justify-center tabular-nums">0</span>
        </a>
      </div>
    </nav>
  </div>
</header>`;

export function renderNavbar({ activePage = 'home' } = {}) {
  return navbarMarkup.replaceAll(`data-nav-link="${activePage}"`, `data-nav-link="${activePage}" aria-current="page"`);
}
