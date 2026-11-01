import React, { useState } from 'react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export default function ReportGenerator() {
    const [filters, setFilters] = useState({
        status: 'All',
        startDate: '',
        endDate: ''
    });

    const handleExportPDF = async () => {
        try {
            // Build query string
            const params = new URLSearchParams(filters).toString();
            const response = await fetch(`/api/reports/custom?${params}`);
            const data = await response.json();

            if (data.length === 0) {
                alert("No data found for these filters.");
                return;
            }

            // Initialize PDF
            const doc = new jsPDF();

            // Header
            doc.setFontSize(18);
            doc.text("SLITA - Allocation & Progress Report", 14, 22);
            doc.setFontSize(11);
            doc.setTextColor(100);
            doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

            // Table Data Mapping
            const tableColumn = ["ID", "Assigned To", "Course/Task", "Type", "Status", "Date"];
            const tableRows = data.map(item => [
                item.id,
                item.teacher,
                item.course_name,
                item.task_type,
                item.status,
                new Date(item.created_at).toLocaleDateString()
            ]);

            // Render Table
            doc.autoTable({
                head: [tableColumn],
                body: tableRows,
                startY: 40,
                theme: 'grid',
                styles: { fontSize: 9 },
                headStyles: { fillColor: [59, 130, 246] } // SLITA Blue theme
            });

            // Save file
            doc.save(`SLITA_Report_${new Date().getTime()}.pdf`);

        } catch (error) {
            console.error("Failed to generate report", error);
        }
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 mt-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-700">Custom Reports Engine</h3>
            <div className="flex flex-wrap gap-4 items-end">

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <select
                        className="border-gray-300 rounded-md shadow-sm p-2 border"
                        value={filters.status}
                        onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    >
                        <option value="All">All</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Completed">Completed</option>
                        <option value="Refused">Refused</option>
                        <option value="Altered">Altered</option>
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
                    <input
                        type="date"
                        className="border-gray-300 rounded-md shadow-sm p-2 border"
                        value={filters.startDate}
                        onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
                    <input
                        type="date"
                        className="border-gray-300 rounded-md shadow-sm p-2 border"
                        value={filters.endDate}
                        onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                    />
                </div>

                <button
                    onClick={handleExportPDF}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded shadow-sm transition-colors"
                >
                    Export to PDF
                </button>
            </div>
        </div>
    );
}