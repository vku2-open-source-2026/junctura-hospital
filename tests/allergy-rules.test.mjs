// SPDX-FileCopyrightText: 2026 Junctura Contributors
// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import test from "node:test";
import { findAllergyConflicts } from "../server/allergy-rules.mjs";

test("shared allergy rules match by name and by class after folding", () => {
  const severity = "severe";
  for (const [medicine, allergen] of [
    ["Amoxicillin 500mg", "Penicillin"],
    ["Amoxicillin + acid clavulanic", "Penicillin"],
    ["Ibuprofen", "Aspirin"],
    ["Aspirin", "Ibuprofen"],
    ["Cotrimoxazol", "Sulfamid"],
    ["Cotrimoxazol", "SULFAMID"],
    ["Cotrimoxazol", "Sülfamid"],
    ["Đậu phộng", "Dau phong"],
  ]) {
    assert.deepEqual(findAllergyConflicts([{ name: medicine }], [{ substance: allergen, severity }]),
      [{ medicine, allergen, severity }]);
  }
  for (const [name, substance] of [["Paracetamol", "Penicillin"], ["Ibuprofen", "Ib"], ["Ib", "Ibuprofen"]]) {
    assert.deepEqual(findAllergyConflicts([{ name }], [{ substance, severity }]), []);
  }
});
