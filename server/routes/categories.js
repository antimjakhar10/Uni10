const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// Helper to normalize updates from body
function buildCategoryPayload(body = {}) {
  const payload = {};
  if (typeof body.name !== 'undefined') payload.name = String(body.name).trim();
  if (typeof body.description !== 'undefined') payload.description = String(body.description || '').trim();
  if (typeof body.gender !== 'undefined') payload.gender = String(body.gender || 'unisex').trim();
  if (typeof body.active !== 'undefined') payload.active = !!body.active;
  if (typeof body.slug !== 'undefined') payload.slug = String(body.slug || '').trim();
  if (typeof body.imageUrl !== 'undefined') payload.imageUrl = String(body.imageUrl || '').trim();
  const parentId = body.parentId || body.parent || null;
  if (typeof parentId !== 'undefined') payload.parent = parentId ? String(parentId) : null;
  return payload;
}

// List categories (optionally filter by parent)
router.get('/', async (req, res) => {
  // Cache categories for 1 hour (they change less frequently)
  res.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=300');
  try {
    const { parent } = req.query;
    const filter = { active: true };
    if (typeof parent !== 'undefined') {
      const p = String(parent);
      if (p === '' || p.toLowerCase() === 'null' || p === '0') {
        filter.parent = null;
      } else {
        filter.parent = p;
      }
    }
    const docs = await Category.find(filter).sort({ name: 1 }).lean();
    return res.json({ ok: true, data: docs });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Create category (admin)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name } = req.body || {};
    console.log('[Category POST] req.body:', req.body);
    if (!name) return res.status(400).json({ ok: false, message: 'Missing name' });
    if (!String(name).trim()) return res.status(400).json({ ok: false, message: 'Name cannot be empty' });

    const payload = buildCategoryPayload(req.body || {});
    const doc = await Category.create(payload);
    return res.json({ ok: true, data: doc });
  } catch (e) {
    console.error('Category create error:', { message: e.message, code: e.code, errorString: String(e) });
    return res.status(500).json({ ok: false, message: e.message || 'Failed to create category' });
  }
});

// Update category (admin)
async function updateCategory(req, res) {
  try {
    console.log('[Category PUT/PATCH] req.body:', req.body);
    const { id } = req.params;
    const updates = buildCategoryPayload(req.body || {});
    console.log('[Category PUT/PATCH] updates payload:', updates);

    const doc = await Category.findByIdAndUpdate(id, updates, { new: true }).lean();
    if (!doc) return res.status(404).json({ ok: false, message: 'Not found' });
    return res.json({ ok: true, data: doc });
  } catch (e) {
    console.error('Category update error:', { message: e.message, code: e.code, errorString: String(e) });
    return res.status(500).json({ ok: false, message: e.message || 'Server error' });
  }
}

router.put('/:id', requireAuth, requireAdmin, updateCategory);
router.patch('/:id', requireAuth, requireAdmin, updateCategory);

// Delete/Deactivate (admin)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await Category.findByIdAndDelete(id).lean();
    if (!doc) return res.status(404).json({ ok: false, message: 'Not found' });
    return res.json({ ok: true, data: doc });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

module.exports = router;
