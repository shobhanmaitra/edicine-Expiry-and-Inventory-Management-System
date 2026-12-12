const router = require('express').Router();
const auth = require('../middleware/auth');
const a = require('../controllers/authController');
const m = require('../controllers/medicineController');
const s = require('../controllers/saleController');
const d = require('../controllers/dashboardController');

router.post('/auth/register', a.register);
router.post('/auth/login', a.login);

router.use(auth);
router.get('/dashboard', d.summary);
router.route('/medicines').get(m.list).post(m.create);
router.route('/medicines/:id').put(m.update).delete(m.remove);
router.post('/medicines/:id/batches', m.addBatch);
router.delete('/medicines/:id/batches/:batchId', m.removeBatch);
router.route('/sales').get(s.list).post(s.create);

module.exports = router;
