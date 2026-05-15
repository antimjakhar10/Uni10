const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String },
    description: { type: String },
    gender: { type: String, enum: ['male', 'female', 'unisex'], default: 'unisex' },
    active: { type: Boolean, default: true },
    // Parent category reference (null for top-level categories)
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    imageUrl: { type: String },
  },
  { timestamps: true },
);

CategorySchema.pre('save', function (next) {
  if (!this.slug && this.name) {
    this.slug = String(this.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

const Category = mongoose.model('Category', CategorySchema);

// Drop unique indexes to allow duplicate category names
Category.collection.getIndexes().then(indexes => {
  if (indexes.name_1) {
    Category.collection.dropIndex('name_1').then(() => {
      console.log('Dropped unique index on name field');
    }).catch(err => {
      console.log('Index cleanup error (can be ignored):', err.message);
    });
  }
  if (indexes.slug_1) {
    Category.collection.dropIndex('slug_1').then(() => {
      console.log('Dropped unique index on slug field');
    }).catch(err => {
      console.log('Index cleanup error (can be ignored):', err.message);
    });
  }
}).catch(err => {
  console.log('Error getting indexes (can be ignored):', err.message);
});

module.exports = Category;
