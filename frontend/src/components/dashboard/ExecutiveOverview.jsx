import React, { useState, useEffect } from 'react';
import {
    PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import StrategicRadarChart from './StrategicRadarChart';

// Standard SLITA/Corporate color palette for statuses
const COLORS = {
    'Accepted':  '#10B981',
    'Refused':   '#EF4444',
    'Altered':   '#F59E0B',
    'Pending':   '#6B7280',
    'Completed': '#3B82F6'
};

export default function ExecutiveOverview() {
    const [chartData, setChartData] = useState({ statusDistribution: [], departmentProgress: [] });

    useEffect(() => {
        fetch('/api/analytics/summary')
            .then(res => res.json())
            .then(data => setChartData(data))
            .catch(err => console.error('Error fetching charts:', err));
    }, []);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Task Status Donut Chart */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold mb-4 text-gray-700">Allocation Status Distribution</h3>
                <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={chartData.statusDistribution}
                                innerRadius={80}
                                outerRadius={110}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {chartData.statusDistribution.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[entry.name] || '#8884d8'} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend verticalAlign="bottom" height={36} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Strategic Alignment Radar Chart */}
            <StrategicRadarChart />

            {/* Department / Course Progress Bar Chart */}
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold mb-4 text-gray-700">Completed Tasks by Type</h3>
                <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData.departmentProgress}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis />
                            <Tooltip cursor={{ fill: '#f3f4f6' }} />
                            <Bar dataKey="completed" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}