import { mountCustomerLayout } from './layout.js';
import { initHomePage, loadHomeProducts } from './pages/customer/home.js';

mountCustomerLayout('home');
initHomePage();
loadHomeProducts();
