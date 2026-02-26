const express = require('express');
const router = express.Router();
const {
    createReview,
    getContentReviews,
    updateReview,
    deleteReview,
    getUserReviews
} = require('../controllers/reviewController');

const { protect, optionalProtect } = require('../middleware/auth');

router.post('/', protect, createReview);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);
router.get('/user', protect, getUserReviews);


router.get('/content/:contentId', optionalProtect, getContentReviews);

module.exports = router;