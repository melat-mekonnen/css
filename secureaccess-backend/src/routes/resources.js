const router = require('express').Router();
const resourceController = require('../controllers/resourceController');

const capabilityMw = require('../middleware/capabilityMw');

router.post('/', capabilityMw('create_resource'), resourceController.create);
router.get('/:id', resourceController.read);
router.put('/:id', resourceController.update);
router.delete('/:id', resourceController.remove);
router.post('/:id/permissions', resourceController.permissions);
router.get('/:id/permissions', resourceController.getPermissions);
router.delete('/:id/permissions/:permissionId', resourceController.deletePermission);

module.exports = router;

