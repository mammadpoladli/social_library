const express = require('express');
const router = express.Router();
const {
    createList,
    getUserLists,
    getListDetails,
    updateList,
    deleteList,
    addItemToList,
    removeItemFromList
} = require('../controllers/customListController');
const { protect } = require('../middleware/auth');

router.post('/', protect, createList);
router.put('/:id', protect, updateList);
router.delete('/:id', protect, deleteList);
router.post('/:id/items', protect, addItemToList);
router.delete('/:id/items/:itemId', protect, removeItemFromList);
router.get('/user/:userId', getUserLists);
router.get('/:id', getListDetails);

module.exports = router;

