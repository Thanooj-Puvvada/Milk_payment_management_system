import React from "react";
import ActionHub from "../components/ActionHub";
import { FileTextIcon, SearchIcon } from "../components/Icons";

const ViewDetails = () => (
  <ActionHub
    title="View Records"
    subtitle="Search milk collection history by customer ID or session date"
    cards={[
      {
        to: "/view-by-name",
        title: "View by Customer ID",
        description: "Inspect a customer's supplier and distributor entries across a date range.",
        cta: "Search by ID",
        icon: SearchIcon,
        tone: "violet",
      },
      {
        to: "/view-by-date",
        title: "View by Date & Session",
        description: "Review all AM or PM milk collection records for a specific day.",
        cta: "Search by date",
        icon: FileTextIcon,
        tone: "teal",
      },
    ]}
  />
);

export default ViewDetails;
