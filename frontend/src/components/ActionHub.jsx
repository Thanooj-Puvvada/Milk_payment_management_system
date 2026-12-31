import React from "react";
import { Link } from "react-router-dom";
import AppLayout from "./AppLayout";
import { ArrowRightIcon } from "./Icons";

const ActionHub = ({ title, subtitle, backTo = "/dashboard", cards }) => {
  return (
    <AppLayout title={title} subtitle={subtitle} backTo={backTo}>
      <div className="action-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.to} to={card.to} className="action-card">
              <div>
                <div className={`card-icon ${card.tone || "teal"}`}>
                  <Icon size={22} />
                </div>
                <h3>{card.title}</h3>
                <p>{card.description}</p>
              </div>
              <span className="card-cta">
                <span>{card.cta}</span>
                <ArrowRightIcon size={15} />
              </span>
            </Link>
          );
        })}
      </div>
    </AppLayout>
  );
};

export default ActionHub;
