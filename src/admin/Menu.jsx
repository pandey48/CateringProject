"use client";

import { useEffect, useState } from "react";
import { Trash2, Search, Pencil, Save, X, Plus } from "lucide-react";
import API_URL from "../config";

const MENU_CATEGORIES = ["नाश्ता", "भोजन", "फास्ट फूड"];
const MENU_FILTERS = [
  { value: "Any", label: "Any (सभी)" },
  ...MENU_CATEGORIES.map((category) => ({ value: category, label: category })),
];

export default function Menu() {
  const [menus, setMenus] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Any");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ dishName: "", category: "", ingredients: [] });
  const [editError, setEditError] = useState("");

  const [form, setForm] = useState({
    dishName: "",
    category: "",
  });

  const [ingredients, setIngredients] = useState([
    {
      category: "",
      name: "",
      quantity: "",
      unit: "Kg",
    },
  ]);

  // Fetch Menu
  const fetchMenus = async () => {
    try {
      const res = await fetch(`${API_URL}/api/menu`);
      const data = await res.json();
      setMenus(data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchMenus();
  }, []);

  // Dish Form Change
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Ingredient Change
  const handleIngredientChange = (index, e) => {
    const values = [...ingredients];
    values[index][e.target.name] = e.target.value;
    setIngredients(values);
  };

  // Add Ingredient Row
  const addIngredient = () => {
    setIngredients([
      ...ingredients,
      {
        category: "",
        name: "",
        quantity: "",
        unit: "Kg",
      },
    ]);
  };

  const startEditing = (menu) => {
    setEditingId(menu._id);
    setEditError("");
    setEditForm({
      dishName: menu.dishName || "",
      category: menu.category || "",
      ingredients: (menu.ingredients || []).map((ingredient) => ({
        category: ingredient.category || "",
        name: ingredient.name || "",
        quantity: String(ingredient.quantityText ?? ingredient.quantity ?? ""),
        unit: ingredient.unit || "Kg",
      })),
    });
  };

  const updateEditIngredient = (index, field, value) => {
    setEditForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient, ingredientIndex) =>
        ingredientIndex === index ? { ...ingredient, [field]: value } : ingredient
      ),
    }));
  };

  const addEditIngredient = () => {
    setEditForm((current) => ({
      ...current,
      ingredients: [...current.ingredients, { category: "", name: "", quantity: "", unit: "Kg" }],
    }));
  };

  const saveMenuEdit = async (event) => {
    event.preventDefault();
    const cleanedIngredients = editForm.ingredients
      .filter((ingredient) => ingredient.name.trim() || ingredient.quantity.trim())
      .map((ingredient) => ({
        ...ingredient,
        name: ingredient.name.trim(),
        quantity: Number(ingredient.quantity),
        quantityText: ingredient.quantity.trim(),
      }));

    if (!editForm.dishName.trim()) {
      setEditError("Dish name is required.");
      return;
    }
    if (cleanedIngredients.some((ingredient) => !ingredient.name || !ingredient.quantityText || !Number.isFinite(ingredient.quantity))) {
      setEditError("Each ingredient needs a name and a valid quantity.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/menu/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dishName: editForm.dishName.trim(),
          category: editForm.category.trim(),
          ingredients: cleanedIngredients,
        }),
      });
      if (!response.ok) throw new Error("Could not save menu changes.");
      setEditingId(null);
      setEditError("");
      await fetchMenus();
    } catch (error) {
      setEditError(error.message || "Could not save menu changes.");
    }
  };

  // Save Menu
  const addMenu = async (e) => {
    e.preventDefault();

    const res = await fetch(`${API_URL}/api/menu`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...form,
        ingredients,
      }),
    });

    if (res.ok) {
      alert("Menu Added Successfully");

      setForm({
        dishName: "",
        category: "",
      });

      setIngredients([
        {
          category: "",
          name: "",
          quantity: "",
          unit: "Kg",
        },
      ]);

      fetchMenus();
    }
  };

  // Delete Menu
  const deleteMenu = async (id) => {
    if (!window.confirm("Delete this menu?")) return;

    await fetch(`${API_URL}/api/menu/${id}`, {
      method: "DELETE",
    });

    fetchMenus();
  };

  const filteredMenu = menus.filter((item) => {
    const matchesSearch = item.dishName.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "Any" || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="w-full min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">Menu Management</h1>
        <p className="mt-1 text-sm text-slate-500">Create, update, and manage your catering menu</p>
      </div>

      {editingId && (
        <form onSubmit={saveMenuEdit} className="space-y-5 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-800">Edit menu and ingredients</h2>
            <button type="button" onClick={() => { setEditingId(null); setEditError(""); }} className="rounded-lg p-2 text-slate-500 hover:bg-white" aria-label="Cancel editing">
              <X size={20} />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Dish name
              <input value={editForm.dishName} onChange={(event) => setEditForm({ ...editForm, dishName: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3" required />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Category (optional)
              <select value={editForm.category} onChange={(event) => setEditForm({ ...editForm, category: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3">
                <option value="">Select category (optional)</option>
                {editForm.category && !MENU_CATEGORIES.includes(editForm.category) && <option value={editForm.category}>{editForm.category}</option>}
                {MENU_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
          </div>

          <div className="space-y-3">
            {editForm.ingredients.map((ingredient, index) => (
              <div key={`${editingId}-${index}`} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-2 xl:grid-cols-4">
                <label className="text-xs font-semibold text-slate-600">
                  Ingredient
                  <input value={ingredient.name} onChange={(event) => updateEditIngredient(index, "name", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm font-normal text-slate-800" />
                </label>
                <label className="text-xs font-semibold text-slate-600">
                  Quantity
                  <input inputMode="decimal" value={ingredient.quantity} onChange={(event) => updateEditIngredient(index, "quantity", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm font-normal text-slate-800" />
                </label>
                <label className="text-xs font-semibold text-slate-600">
                  Unit
                  <input value={ingredient.unit} onChange={(event) => updateEditIngredient(index, "unit", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm font-normal text-slate-800" />
                </label>
                <label className="text-xs font-semibold text-slate-600">
                  Ingredient category (optional)
                  <select value={ingredient.category} onChange={(event) => updateEditIngredient(index, "category", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm font-normal text-slate-800">
                    <option value="">Select category (optional)</option>
                    {ingredient.category && !["Vegetable", "Grocery", "Dairy", "Spices", "Dry Fruits", "Other"].includes(ingredient.category) && (
                      <option value={ingredient.category}>{ingredient.category}</option>
                    )}
                    <option value="Vegetable">🥬 सब्जी</option>
                    <option value="Grocery">🛒 किराना</option>
                    <option value="Dairy">🥛 डेयरी</option>
                    <option value="Spices">🌶️ मसाले</option>
                    <option value="Dry Fruits">🥜 ड्राई फ्रूट</option>
                    <option value="Other">📦 अन्य</option>
                  </select>
                </label>
              </div>
            ))}
          </div>

          <button type="button" onClick={addEditIngredient} className="inline-flex items-center gap-2 rounded-xl border border-green-700 px-4 py-2.5 text-sm font-semibold text-green-800 hover:bg-green-50">
            <Plus size={17} /> Add ingredient
          </button>
          {editError && <p role="alert" className="text-sm font-medium text-red-700">{editError}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700">
              <Save size={17} /> Save changes
            </button>
            <button type="button" onClick={() => { setEditingId(null); setEditError(""); }} className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
          </div>
        </form>
      )}

      <form onSubmit={addMenu} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <input
            type="text"
            name="dishName"
            placeholder="Dish Name"
            value={form.dishName}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none transition focus:border-blue-500 focus:bg-white"
            required
          />

          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none transition focus:border-blue-500 focus:bg-white"
            required
          >
            <option value="">Select menu category</option>
            {MENU_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>

        </div>

        <div className="mt-8">
          <h2 className="mb-4 text-xl font-bold text-slate-800">Ingredients</h2>

          {ingredients.map((ingredient, index) => (
            <div key={index} className="mb-4 grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
              <select
                name="category"
                value={ingredient.category}
                onChange={(e) => handleIngredientChange(index, e)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none transition focus:border-blue-500 focus:bg-white"
              >
                <option value="">Category (optional)</option>
                <option value="Vegetable">🥬 सब्जी</option>
                <option value="Grocery">🛒 किराना</option>
                <option value="Dairy">🥛 डेयरी</option>
                <option value="Spices">🌶️ मसाले</option>
                <option value="Dry Fruits">🥜 ड्राई फ्रूट</option>
                <option value="Other">📦 अन्य</option>
              </select>

              <input
                type="text"
                name="name"
                placeholder="Ingredient Name"
                value={ingredient.name}
                onChange={(e) => handleIngredientChange(index, e)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none transition focus:border-blue-500 focus:bg-white"
              />

              <input
                type="number"
                name="quantity"
                placeholder="Quantity"
                value={ingredient.quantity}
                onChange={(e) => handleIngredientChange(index, e)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none transition focus:border-blue-500 focus:bg-white"
              />

              <select
                name="unit"
                value={ingredient.unit}
                onChange={(e) => handleIngredientChange(index, e)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 outline-none transition focus:border-blue-500 focus:bg-white"
              >
                <option>Kg</option>
                <option>Gram</option>
                <option>Liter</option>
                <option>Piece</option>
              </select>
            </div>
          ))}

          <button
            type="button"
            onClick={addIngredient}
            className="rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
          >
            + Add Ingredient
          </button>
        </div>

        <button
          type="submit"
          className="mt-8 w-full rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
        >
          Add Menu
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="relative w-full sm:w-80">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search Dish..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter menus by category">
          {MENU_FILTERS.map((category) => (
            <button
              key={category.value}
              type="button"
              aria-pressed={categoryFilter === category.value}
              onClick={() => setCategoryFilter(category.value)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${categoryFilter === category.value ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      {/* Menu List - Mobile Cards / Desktop Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        
        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="p-4 font-semibold">Dish</th>
                <th className="p-4 font-semibold">Ingredients and quantities</th>
                <th className="p-4 font-semibold">Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredMenu.map((item) => (
                <tr key={item._id} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="p-4 font-medium text-slate-800">{item.dishName}</td>
                  <td className="p-4 text-slate-600">
                    <div className="flex flex-wrap gap-2">
                      {(item.ingredients || []).map((ingredient, index) => (
                        <span key={`${ingredient.name}-${index}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs">
                          {ingredient.name}: {ingredient.quantityText || ingredient.quantity} {ingredient.unit}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => startEditing(item)}
                        className="inline-flex items-center justify-center rounded-lg bg-blue-50 p-2 text-blue-700 transition hover:bg-blue-100"
                        aria-label={`Edit ${item.dishName}`}
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        onClick={() => deleteMenu(item._id)}
                        className="inline-flex items-center justify-center rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                        aria-label={`Delete ${item.dishName}`}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3 p-4">
          {filteredMenu.map((item) => (
            <div key={item._id} className="border border-slate-200 rounded-lg p-4">
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <h3 className="font-bold text-slate-800">{item.dishName}</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(item.ingredients || []).map((ingredient, index) => (
                      <span key={`${ingredient.name}-${index}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                        {ingredient.name}: {ingredient.quantityText || ingredient.quantity} {ingredient.unit}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => startEditing(item)}
                  className="mr-2 inline-flex items-center justify-center rounded-lg bg-blue-50 p-2 text-blue-700 transition hover:bg-blue-100"
                  aria-label={`Edit ${item.dishName}`}
                >
                  <Pencil size={18} />
                </button>
                <button
                  onClick={() => deleteMenu(item._id)}
                  className="inline-flex items-center justify-center rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                  aria-label={`Delete ${item.dishName}`}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
