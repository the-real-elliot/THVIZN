import React, { useState } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { CollectionSlug, ProductCategory } from '../../types/store';

export const AdminCategoriesPage: React.FC = () => {
  const { db, saveCategory, deleteCategory } = useStore();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [tagline, setTagline] = useState('');
  const [image, setImage] = useState('/images/categories/cat-tshirts.webp');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;
    saveCategory({
      id: `cat_${Date.now()}`,
      name: name.trim(),
      slug: slug.trim().toLowerCase() as ProductCategory,
      tagline: tagline.trim() || 'Seasonal Cut',
      image: image.trim(),
      active: true,
    });
    setName('');
    setSlug('');
    setTagline('');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
          Catalogue Taxonomy
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Categories</h1>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-neutral-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
            Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
            }}
            placeholder="e.g. Shirts"
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
            Slug
          </label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
            Tagline
          </label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Heavyweight Poplin"
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
            Image Path
          </label>
          <input
            type="text"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs font-mono"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded bg-black px-4 py-2 text-xs font-bold uppercase text-white"
        >
          <Plus className="h-3.5 w-3.5" /> Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {db.categories.map((cat) => {
          const count = db.products.filter((p) => p.category === cat.slug).length;
          return (
            <div key={cat.id} className="rounded-lg border border-neutral-200 bg-white p-4 flex gap-3.5">
              <img src={cat.image} alt={cat.name} className="h-20 w-16 object-cover bg-[#EFEFEF]" />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-950">{cat.name}</h3>
                    <p className="text-[11px] text-neutral-500">{cat.tagline}</p>
                    <p className="mt-1 text-[11px] font-mono text-neutral-500">
                      {count} product(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    aria-label={`Delete ${cat.name}`}
                    className="text-neutral-400 hover:text-[#FF2C2C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => saveCategory({ ...cat, active: !cat.active })}
                  className={`mt-2 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                    cat.active ? 'bg-black text-white' : 'bg-neutral-200 text-neutral-700'
                  }`}
                >
                  {cat.active && <Check className="h-2.5 w-2.5" />}
                  {cat.active ? 'Active' : 'Hidden'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AdminCollectionsPage: React.FC = () => {
  const { db, saveCollection, deleteCollection } = useStore();
  const [title, setTitle] = useState('');
  const [eyebrow, setEyebrow] = useState('CAPSULE RELEASE');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('/images/editorial/featured-monolith.webp');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-') as CollectionSlug;
    saveCollection({
      id: `col_${Date.now()}`,
      slug,
      title: title.trim(),
      eyebrow: eyebrow.trim(),
      description: description.trim() || 'Seasonal THVIZN capsule drop.',
      image: image.trim(),
      featured: false,
      active: true,
    });
    setTitle('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
          Catalogue Taxonomy
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Collections</h1>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-neutral-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
            Collection Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Winter Utility"
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
            Eyebrow Label
          </label>
          <input
            type="text"
            value={eyebrow}
            onChange={(e) => setEyebrow(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short campaign line"
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
            Banner Image Path
          </label>
          <input
            type="text"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs font-mono"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded bg-black px-4 py-2 text-xs font-bold uppercase text-white"
        >
          <Plus className="h-3.5 w-3.5" /> Add Collection
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {db.collections.map((col) => {
          const count = db.products.filter((p) => p.collections.includes(col.slug)).length;
          return (
            <div key={col.id} className="rounded-lg border border-neutral-200 bg-white overflow-hidden flex flex-col sm:flex-row">
              <img
                src={col.image}
                alt={col.title}
                className="h-36 sm:h-auto sm:w-40 object-cover bg-[#EFEFEF]"
              />
              <div className="p-4 flex-1 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-[#FF2C2C]">{col.eyebrow}</p>
                    <h3 className="text-base font-bold text-neutral-950">{col.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCollection(col.id)}
                    aria-label={`Delete ${col.title}`}
                    className="text-neutral-400 hover:text-[#FF2C2C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs text-neutral-600">{col.description}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-mono text-neutral-500">{count} product(s)</span>
                  <button
                    type="button"
                    onClick={() => saveCollection({ ...col, active: !col.active })}
                    className={`rounded px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      col.active ? 'bg-black text-white' : 'bg-neutral-200 text-neutral-700'
                    }`}
                  >
                    {col.active ? 'Active' : 'Hidden'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
