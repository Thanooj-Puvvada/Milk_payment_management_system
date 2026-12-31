import React from "react";
import ActionHub from "../components/ActionHub";
import { GridIcon, PlusIcon, TrashIcon } from "../components/Icons";

const Suppliers = () => (
  <ActionHub
    title="Suppliers"
    subtitle="Add daily milk collection records or remove incorrect entries"
    cards={[
      {
        to: "/add_supplier",
        title: "Add Supplier Entry",
        description: "Log AM/PM milk quantity and fat percentage for a supplier.",
        cta: "Add supplier entry",
        icon: PlusIcon,
        tone: "blue",
      },
      {
        to: "/remove_supplier",
        title: "Remove Supplier Entry",
        description: "Delete a supplier collection entry by ID, date, and session.",
        cta: "Remove entry",
        icon: TrashIcon,
        tone: "rose",
      },
      {
        to: "/bulk-entry",
        title: "Bulk Session Grid",
        description: "Enter AM/PM quantities and fat % for all suppliers on one screen.",
        cta: "Open bulk grid",
        icon: GridIcon,
        tone: "teal",
      },
    ]}
  />
);

export default Suppliers;
