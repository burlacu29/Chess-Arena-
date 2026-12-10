"use client";

import { useState } from "react";

const sections = [
  {
    title: "♟ Game Modes",
    items: [
      "Play vs AI",
      "Play for Money",
      "2 Players",
      "3 Players",
    ],
  },
  {
    title: "🏆 Tournaments",
    items: [
           "Weekly Tournaments",
      "My Tournaments",
    ],
  },
  {
    title: "👑 Competitions",
    items: [
      "Chess Arena League",
      "Leaderboard",
    ],
  },
  {
    title: "⚙ Profile & Settings",
    items: [
      "My Profile",
      "Match History",
      "Settings",
    ],
  },
];

export default function ChessArenaMenu() {
  const [opened, setOpened] = useState<number | null>(null);
  const [selected, setSelected] = useState("");

  return (
    <nav style={{
      display: "flex",
      flexWrap: "wrap",
      justifyContent: "center",
      gap: 12,
      padding: 16,
      background: "#191222",
      border: "1px solid #8f68b5",
      borderRadius: 14,
      marginBottom: 18,
    }}>
      {sections.map((section, index) => (
        <div key={section.title} style={{ position: "relative" }}>
          <button
            onClick={() =>
              setOpened(opened === index ? null : index)
            }
            style={{
              background: "#2b1b3c",
              color: "#f5cf83",
              border: "1px solid #9872bd",
              borderRadius: 9,
              padding: "12px 18px",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            {section.title} {opened === index ? "▴" : "▾"}
          </button>

          {opened === index && (
            <div style={{
              position: "absolute",
              top: "100%",
              left: 0,
              zIndex: 100,
              minWidth: 210,
              padding: 8,
              background: "#21152e",
              border: "1px solid #9872bd",
              borderRadius: 10,
              boxShadow: "0 12px 28px #1a0c2999",
            }}>
              {section.items.map(item => (
                <button
                  key={item}
                  onClick={() => {
                    setSelected(item);
                    setOpened(null);
                    if (item === "Play for Money") {
                      document.getElementById("play-for-money")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }
                  }}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: 11,
                    textAlign: "left",
                    background: "transparent",
                    color: "#f5dba5",
                    border: 0,
                    cursor: "pointer",
                  }}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
      {selected && (
        <div style={{
          width: "100%",
          textAlign: "center",
          color: "#f5cf83",
          fontSize: 13,
        }}>
          Selected: {selected}
        </div>
      )}
    </nav>
  );
}
