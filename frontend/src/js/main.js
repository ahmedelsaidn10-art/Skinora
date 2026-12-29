import { mountCustomerLayout } from './layout.js';
import { initHomePage, loadHomeProducts } from './pages/customer/home.js';
import { initHomeMotion, animateProductCards } from './motion/home-motion.js';

mountCustomerLayout('home');
initHomePage();
initHomeMotion();
loadHomeProducts().then(() => {
  animateProductCards([...document.querySelectorAll('#home-products-grid .product-card')]);
});
