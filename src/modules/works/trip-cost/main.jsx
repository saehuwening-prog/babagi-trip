import React from "react";
import { createRoot } from "react-dom/client";
import TripCostModule from "./TripCostModule";
import "./trip-cost.css";
createRoot(document.getElementById("root")).render(<React.StrictMode><TripCostModule /></React.StrictMode>);