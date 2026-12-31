"use client";

import { useEffect, useState } from "react";
import { createPurchasePDF, generatePurchasePDF } from "../utils/generatePurchasePDF";
import API_URL from "../config";


export default function MaterialCalculator() {
  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState("");
  const [material, setMaterial] = useState([]);
  const [booking, setBooking] = useState(null);
  const [summary, setSummary] = useState([]);
  const [newMaterial, setNewMaterial] = useState({
    category: "Other",
    ingredient: "",
    quantity: "",
    unit: "Kg",
  });
  const groupedSummary = summary.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }

    acc[item.category].push(item);

    return acc;
  }, {});
  

  useEffect(() => {
    fetch(`${API_URL}/api/bookings`)
      .then((res) => res.json())
      .then((data) => setBookings(data));
  }, []);

  const calculateMaterial = async () => {
    if (!selectedBooking) {
      alert("Please select booking");
      return;
    }
    

    try {
      const res = await fetch(`${API_URL}/api/material/${selectedBooking}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Material calculation failed.");

      setBooking(data.booking);
      setMaterial(data.material);
      setSummary(data.summary);
    } catch (error) {
      alert(error.message || "Material calculation failed.");
    }
  };

  const updateSummaryItem = (index, field, value) => {
    setSummary((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [field]: field === "quantity" && value !== "" ? Number(value) : value,
            }
          : item
      )
    );
  };

  const addSummaryItem = (event) => {
    event.preventDefault();
    const quantity = Number(newMaterial.quantity);
    if (
      !newMaterial.ingredient.trim() ||
      !newMaterial.unit.trim() ||
      newMaterial.quantity === "" ||
      !Number.isFinite(quantity) ||
      quantity < 0
    ) {
      alert("Enter an ingredient, unit, and valid quantity.");
      return;
    }

    setSummary((current) => [
      ...current,
      {
        category: newMaterial.category.trim() || "Other",
        ingredient: newMaterial.ingredient.trim(),
        quantity,
        unit: newMaterial.unit.trim(),
      },
    ]);
    setNewMaterial({ category: "Other", ingredient: "", quantity: "", unit: "Kg" });
  };

  const getFinalSummary = () => {
    const hasInvalidItem = summary.some(
      (item) =>
        !String(item.category || "").trim() ||
        !String(item.ingredient || "").trim() ||
        !String(item.unit || "").trim() ||
        item.quantity === "" ||
        !Number.isFinite(Number(item.quantity)) ||
        Number(item.quantity) < 0
    );

    if (summary.length === 0 || hasInvalidItem) {
      alert("Please add at least one material and check every material field.");
      return null;
    }

    return summary.map((item) => ({
      ...item,
      category: item.category.trim(),
      ingredient: item.ingredient.trim(),
      quantity: Number(item.quantity),
      unit: item.unit.trim(),
    }));
  };

  const downloadPDF = () => {
    if (!booking) return;
    const finalSummary = getFinalSummary();
    if (!finalSummary) return;

    try {
      generatePurchasePDF(booking, finalSummary);
    } catch (error) {
      alert(error.message || "Could not create the PDF.");
    }
  };

  const sharePDF = async () => {
    if (!booking) return;
    const finalSummary = getFinalSummary();
    if (!finalSummary) return;

    try {
      const file = createPurchasePDF(booking, finalSummary);
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Purchase material",
          text: `Purchase material for ${booking.customerName}`,
        });
      } else {
        generatePurchasePDF(booking, finalSummary);
        alert("This browser cannot share files directly. The PDF has been downloaded.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        alert(error.message || "Could not share the PDF.");
      }
    }
  };

  const sendWhatsApp = () => {
  if (!booking) return;
  const finalSummary = getFinalSummary();
  if (!finalSummary) return;

  const phoneDigits = String(booking.phone || "").replace(/\D/g, "");
  if (!phoneDigits) {
    alert("Customer phone number is not available.");
    return;
  }
  const phone = phoneDigits.startsWith("91") ? phoneDigits : `91${phoneDigits}`;

  // Category wise group
  const grouped = finalSummary.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {});

  let materialText = "";

  Object.keys(grouped).forEach((category) => {

    const categoryName =
      category === "Vegetable"
        ? "🥬 सब्जी"
        : category === "Grocery"
        ? "🛒 किराना"
        : category === "Dairy"
        ? "🥛 डेयरी"
        : category === "Spices"
        ? "🌶️ मसाले"
        : category === "Dry Fruits"
        ? "🥜 ड्राई फ्रूट"
        : "📦 अन्य";

    materialText += `\n${categoryName}\n`;

    grouped[category].forEach((item) => {
      materialText += `• ${item.ingredient} - ${Number(item.quantity).toFixed(
        2
      )} ${item.unit}\n`;
    });

    materialText += "\n";
  });

  const message = `📋 *Pandey Caterers*

👤 Customer : ${booking.customerName}
🎉 Event : ${booking.eventType}
👥 Persons : ${booking.persons}

${materialText}

🙏 धन्यवाद`;

  window.open(
    `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`,
    "_blank"
  );
};

  return (
    <div className="w-full min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">Material Calculator</h1>
        <p className="mt-1 text-sm text-slate-500">Select a booking and calculate material for the event</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <select
            value={selectedBooking}
            onChange={(e) => {
              setSelectedBooking(e.target.value);
              setBooking(null);
              setMaterial([]);
              setSummary([]);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white"
          >
            <option value="">Select Booking</option>
            {bookings.map((item) => (
              <option key={item._id} value={item._id}>
                {item.customerName} ({item.persons} Persons)
              </option>
            ))}
          </select>

          <button
            onClick={calculateMaterial}
            className="w-full rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
          >
            Calculate Material
          </button>
        </div>
      </div>

      {booking && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="mb-4 text-xl font-bold text-slate-800">Customer Details</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <p className="rounded-xl bg-slate-50 p-3 text-slate-700"><span className="font-semibold">Name:</span> {booking.customerName}</p>
            <p className="rounded-xl bg-slate-50 p-3 text-slate-700"><span className="font-semibold">Phone:</span> {booking.phone}</p>
            <p className="rounded-xl bg-slate-50 p-3 text-slate-700"><span className="font-semibold">Persons:</span> {booking.persons}</p>
            <p className="rounded-xl bg-slate-50 p-3 text-slate-700"><span className="font-semibold">Event:</span> {booking.eventType}</p>
          </div>
        </div>
      )}

      {booking && (
        <div className="space-y-6">
          {/* Material List - Mobile Cards / Desktop Table */}
          {material.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    <th className="p-4 font-semibold">Dish</th>
                    <th className="p-4 font-semibold">Ingredient</th>
                    <th className="p-4 font-semibold">Quantity</th>
                    <th className="p-4 font-semibold">Unit</th>
                  </tr>
                </thead>

                <tbody>
                  {material.map((item, index) => (
                    <tr key={index} className="border-b border-slate-200 hover:bg-slate-50">
                      <td className="p-4 text-slate-800">{item.dish}</td>
                      <td className="p-4 text-slate-600">{item.ingredient}</td>
                      <td className="p-4 text-slate-600">{item.quantity}</td>
                      <td className="p-4 text-slate-600">{item.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-2 p-4">
              {material.map((item, index) => (
                <div key={index} className="border border-slate-200 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-1">Dish: {item.dish}</div>
                  <div className="font-semibold text-slate-800 mb-2">{item.ingredient}</div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Qty: <strong>{item.quantity}</strong></span>
                    <span className="text-slate-600">Unit: <strong>{item.unit}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              onClick={downloadPDF}
              className="w-full rounded-xl bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-700 sm:w-auto"
            >
              📄 Download PDF
            </button>

            <button
              onClick={sharePDF}
              className="w-full rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-700 sm:w-auto"
            >
              📎 Share PDF
            </button>

            <button
              onClick={sendWhatsApp}
              className="w-full rounded-xl bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-700 sm:w-auto"
            >
              📱 Share on WhatsApp
            </button>

            <button
              onClick={() => window.print()}
              className="w-full rounded-xl bg-slate-800 px-5 py-3 font-semibold text-white transition hover:bg-slate-900 sm:w-auto"
            >
              🖨 Print
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="mb-2 text-xl font-bold text-slate-800">Final Purchase Material</h2>
            <p className="mb-5 text-sm text-slate-500">Review and edit quantities, units, or ingredients before downloading or sharing.</p>

            <form onSubmit={addSummaryItem} className="mb-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-5">
              <input
                value={newMaterial.category}
                onChange={(event) => setNewMaterial({ ...newMaterial, category: event.target.value })}
                placeholder="Category"
                aria-label="New material category"
                className="rounded-lg border border-slate-200 bg-white p-2.5"
              />
              <input
                value={newMaterial.ingredient}
                onChange={(event) => setNewMaterial({ ...newMaterial, ingredient: event.target.value })}
                placeholder="Ingredient"
                aria-label="New material ingredient"
                className="rounded-lg border border-slate-200 bg-white p-2.5"
              />
              <input
                type="number"
                min="0"
                step="any"
                value={newMaterial.quantity}
                onChange={(event) => setNewMaterial({ ...newMaterial, quantity: event.target.value })}
                placeholder="Quantity"
                aria-label="New material quantity"
                className="rounded-lg border border-slate-200 bg-white p-2.5"
              />
              <input
                value={newMaterial.unit}
                onChange={(event) => setNewMaterial({ ...newMaterial, unit: event.target.value })}
                placeholder="Unit"
                aria-label="New material unit"
                className="rounded-lg border border-slate-200 bg-white p-2.5"
              />
              <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-700">
                + Add material
              </button>
            </form>

            {summary.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-slate-500">No calculated material. Add items above to create a final list.</p>
            ) : (
              <div className="space-y-3">
                {summary.map((item, index) => (
                  <div key={`${index}-${item.ingredient}`} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-5">
                    <input
                      value={item.category ?? ""}
                      onChange={(event) => updateSummaryItem(index, "category", event.target.value)}
                      aria-label={`Category for ${item.ingredient}`}
                      className="rounded-lg border border-slate-200 p-2.5"
                    />
                    <input
                      value={item.ingredient ?? ""}
                      onChange={(event) => updateSummaryItem(index, "ingredient", event.target.value)}
                      aria-label={`Ingredient ${index + 1}`}
                      className="rounded-lg border border-slate-200 p-2.5"
                    />
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={item.quantity ?? ""}
                      onChange={(event) => updateSummaryItem(index, "quantity", event.target.value)}
                      aria-label={`Quantity for ${item.ingredient}`}
                      className="rounded-lg border border-slate-200 p-2.5"
                    />
                    <input
                      value={item.unit ?? ""}
                      onChange={(event) => updateSummaryItem(index, "unit", event.target.value)}
                      aria-label={`Unit for ${item.ingredient}`}
                      className="rounded-lg border border-slate-200 p-2.5"
                    />
                    <button
                      type="button"
                      onClick={() => setSummary((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                      className="rounded-lg border border-red-200 px-4 py-2.5 font-semibold text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
