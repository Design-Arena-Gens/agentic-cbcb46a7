"use client";

import React from "react";
import Matrix from "../components/Matrix";
import BlueprintEditor from "../components/BlueprintEditor";

export default function Page() {
  return (
    <div className="grid grid-2">
      <section className="card">
        <h2>Eisenhower Matrix</h2>
        <p className="helper">Add tasks in the input below; they'll be placed automatically based on urgency. Toggle importance/urgency anytime.</p>
        <Matrix />
      </section>
      <section className="card">
        <h2>AI Model Blueprint Organizer</h2>
        <p className="helper">Store Instructional Rulesets (IR) and a Knowledge Compendium (KCS). IR is saved as Markdown. KCS is chunked and exported as JSON or JSONL with metadata.</p>
        <BlueprintEditor />
      </section>
    </div>
  );
}
