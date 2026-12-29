const footerLink = 'font-body text-body-md text-cream/70 hover:text-cream transition-colors duration-state-change ease-state-change';
const socialLink = 'inline-flex items-center justify-center w-10 h-10 rounded-full border border-cream/20 text-cream hover:bg-cream hover:text-dark-brown transition-colors duration-state-change ease-state-change';

const footerMarkup = `<footer class="w-full bg-dark-brown text-cream overflow-hidden">
  <div class="max-w-7xl mx-auto px-page-margin sm:px-gutter-xl pt-section-sm lg:pt-section-lg flex flex-col gap-section-sm">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
      <div class="md:col-span-5 flex flex-col gap-gutter-lg">
        <p class="font-headline text-headline-lg-mobile md:text-headline-lg text-cream text-balance">Your skin, <em class="text-clay">gently</em> looked after.</p>
        <div class="flex items-center gap-gutter-sm">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Skinora on Instagram" class="${socialLink}">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1"></circle></svg>
          </a>
          <a href="https://pinterest.com" target="_blank" rel="noopener noreferrer" aria-label="Skinora on Pinterest" class="${socialLink}">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M9.5 19l1.5-6.5m0 0c-.5-.8-.5-2 0-3 .7-1.2 2.2-1.5 3.3-.8 1 .6 1.4 2 1 3.3-.4 1.3-1.5 2-2.7 1.8-.6-.1-1.1-.5-1.4-1"></path></svg>
          </a>
          <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Skinora on Facebook" class="${socialLink}">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"></path></svg>
          </a>
        </div>
      </div>

      <div class="md:col-span-3 md:col-start-7 flex flex-col gap-gutter-md">
        <h3 class="font-body text-label-sm uppercase text-clay">Explore</h3>
        <ul class="flex flex-col gap-gutter-sm">
          <li><a href="/" class="${footerLink}">Home</a></li>
          <li><a href="/pages/customer/shop.html" class="${footerLink}">Shop all</a></li>
          <li><a href="/pages/customer/shop.html?skin_type=Oily" class="${footerLink}">Oily skin</a></li>
          <li><a href="/pages/customer/shop.html?skin_type=Dry" class="${footerLink}">Dry skin</a></li>
          <li><a href="/pages/customer/shop.html?skin_type=Combination" class="${footerLink}">Combination skin</a></li>
        </ul>
      </div>

      <div class="md:col-span-3 flex flex-col gap-gutter-md">
        <h3 class="font-body text-label-sm uppercase text-clay">Customer Care</h3>
        <ul class="flex flex-col gap-gutter-sm">
          <li><a href="/pages/customer/my-profile.html" class="${footerLink}">My Account</a></li>
          <li><a href="/pages/customer/my-orders.html" class="${footerLink}">My Orders</a></li>
          <li><a href="/pages/customer/wishlist.html" class="${footerLink}">Wishlist</a></li>
          <li><a href="/pages/customer/cart.html" class="${footerLink}">Shopping Bag</a></li>
        </ul>
      </div>
    </div>

    <div class="flex flex-col gap-gutter-md">
      <p class="font-headline text-cream leading-none tracking-tighter text-[26vw] md:text-[20vw] xl:text-[17rem] -mb-[0.12em] select-none" aria-hidden="true" data-footer-wordmark>Skinora</p>
      <div class="border-t border-cream/15 py-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
        <p class="font-body text-body-sm text-cream/60">&copy; 2026 Skinora. All rights reserved.</p>
        <p class="font-body text-body-sm text-cream/60">Skincare selected with care.</p>
      </div>
    </div>
  </div>
</footer>`;

export function renderFooter() {
  return footerMarkup;
}
