"use client";

import { useState } from "react";

const sections = [
  {
    title: "♟ Moduri de joc",
    items: [
      "Joc contra AI",
      "2 jucători",
      "3 jucători",
    ],
  },
  {
    title: "🏆 Turnee",
    items: [
           "Turnee săptămânale",
      "Turneele mele",
    ],
  },
  {
    title: "👑 Competiții",
    items: [
      "Liga Chess Arena",
      "Clasament",
    ],
  },
  {
    title: "⚙ Profil și setări",
    items: [
      "Profilul meu",
      "Istoric partide",
      "Setări",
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
      background: "#11100e",
      border: "1px solid #a87a35",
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
              background: "#211b15",
              color: "#f5cf83",
              border: "1px solid #b98a43",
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
              background: "#17130f",
              border: "1px solid #b98a43",
              borderRadius: 10,
              boxShadow: "0 12px 28px #0009",
            }}>
              {section.items.map(item => (
                <button
                  key={item}
                  onClick={() => {
                    setSelected(item);
                    setOpened(null);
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
          Selectat: {selected}
        </div>
      )}
    </nav>
  );
}
