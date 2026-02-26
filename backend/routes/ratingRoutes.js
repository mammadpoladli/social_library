const express = require('express');
const router = express.Router();
const {
    createOrUpdateRating,
    getContentRatings,
    getUserRating,
    deleteRating,
    getUserRatings
} = require('../controllers/ratingController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/', createOrUpdateRating);
router.get('/user', getUserRatings);
router.get('/user/:contentId', getUserRating);
router.get('/content/:contentId', getContentRatings);
router.delete('/:id', deleteRating);

module.exports = router;

