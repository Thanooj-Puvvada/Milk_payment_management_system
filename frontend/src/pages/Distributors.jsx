import React from "react";
import ActionHub from "../components/ActionHub";
import { GridIcon, PlusIcon, TrashIcon } from "../components/Icons";

const Distributors = () => (
  <ActionHub
    title="Distributors"
    subtitle="Record daily milk distribution entries or remove mistaken records"
    cards={[
      {
        to: "/add-distributor",
        title: "Add Distributor Entry",
        description: "Log AM/PM milk quantity and fat percentage for a distributor.",
        cta: "Add distributor entry",
        icon: PlusIcon,
        tone: "amber",
      },
      {
        to: "/remove-distributor",
        title: "Remove Distributor Entry",
        description: "Delete a distributor record by ID, date, and session.",
        cta: "Remove entry",
        icon: TrashIcon,
        tone: "rose",
      },
      {
        to: "/bulk-entry",
        title: "Bulk Session Grid",
        description: "Enter AM/PM quantities and fat % for all distributors on one screen.",
        cta: "Open bulk grid",
        icon: GridIcon,
        tone: "teal",
      },
    ]}
  />
);

export default Distributors;
