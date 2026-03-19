import express from 'express';
import { 
  createProduct, 
  getProducts, 
  getMyListings, 
  getMyPurchases, 
  buyProduct, 
  deleteProduct 
} from '../controller/product.controller.js';
import { protect } from '../middlerware/auth.middleware.js';

const router = express.Router();

// Public route (to see available products)
router.get('/', getProducts);

// Protected routes
router.use(protect);

router.post('/', createProduct);
router.get('/my-listings', getMyListings);
router.get('/my-purchases', getMyPurchases);
router.patch('/:id/buy', buyProduct);
router.delete('/:id', deleteProduct);

export default router;
