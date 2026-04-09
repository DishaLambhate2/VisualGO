

import { ResponsiveContainer } from "recharts";

export const ChartContainer = ({ children }) => {
  return (
    <div style={{ width: "100%", height: 308, minHeight:30 , maxHeight:500 }}>
     <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
};
