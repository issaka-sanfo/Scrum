import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useProject } from "../hooks/useProjects";
import { useSprints, useBurndown, useVelocity } from "../hooks/useSprints";
import BurndownChart from "../components/Charts/BurndownChart";
import VelocityChart from "../components/Charts/VelocityChart";

export default function MetricsPage() {
  const { projectId } = useParams();
  const { project } = useProject(projectId);
  const { sprints } = useSprints(projectId);
  const { data: velocityData } = useVelocity(projectId);

  const activeSprint = sprints.find((s) => s.status === "ACTIVE");
  const [selectedSprintId, setSelectedSprintId] = useState<string | undefined>(undefined);

  const sprintForBurndown = selectedSprintId || activeSprint?.id;
  const { data: burndownData } = useBurndown(sprintForBurndown);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
          <Link to="/" className="hover:text-primary-600">Projects</Link>
          <span>/</span>
          <Link to={`/projects/${projectId}`} className="hover:text-primary-600">{project?.key}</Link>
          <span>/</span>
          <span>Metrics</span>
        </div>
        <h1 className="text-2xl font-bold">Agile Metrics</h1>
      </div>

      <div className="space-y-6">
        {/* Burndown */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <h2 className="font-semibold">Sprint Burndown</h2>
            <select
              className="input py-1 text-sm w-auto"
              value={sprintForBurndown || ""}
              onChange={(e) => setSelectedSprintId(e.target.value || undefined)}
            >
              <option value="">Select Sprint</option>
              {sprints
                .filter((s) => s.status !== "PLANNING")
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.status === "ACTIVE" ? "(Active)" : ""}
                  </option>
                ))}
            </select>
          </div>
          {burndownData ? (
            <BurndownChart data={burndownData.burndownData} totalPoints={burndownData.totalPoints} />
          ) : (
            <div className="card p-12 text-center text-gray-400">
              Select a sprint to view burndown chart
            </div>
          )}
        </div>

        {/* Velocity */}
        {velocityData && velocityData.velocityData.length > 0 ? (
          <VelocityChart data={velocityData.velocityData} avgVelocity={velocityData.avgVelocity} />
        ) : (
          <div className="card p-12 text-center text-gray-400">
            Complete sprints to see velocity data
          </div>
        )}
      </div>
    </div>
  );
}
