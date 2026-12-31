import React from "react";
import ActionHub from "../components/ActionHub";
import { PlusIcon, UsersIcon } from "../components/Icons";

const Customers = () => (
  <ActionHub
    title="Customers"
    subtitle="Register new dairy members or browse and manage existing accounts"
    cards={[
      {
        to: "/add-customers",
        title: "Add Customer",
        description: "Create a new customer profile with unique ID, name, and phone number.",
        cta: "Add new customer",
        icon: PlusIcon,
        tone: "teal",
      },
      {
        to: "/view-customers",
        title: "View Customers",
        description: "Search all registered customers and remove outdated accounts.",
        cta: "Browse customer directory",
        icon: UsersIcon,
        tone: "blue",
      },
    ]}
  />
);

export default Customers;
