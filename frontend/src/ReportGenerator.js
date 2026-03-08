import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable"; // Import directly

export const generateMedicalReport = (disease, recommendation) => {
    try {
        const doc = new jsPDF();

        // 1. Header Styling
        doc.setFillColor(30, 58, 138); 
        doc.rect(0, 0, 210, 30, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.text("DERMA-LOGIC AI REPORT", 14, 20);

        // 2. Body Details
        doc.setTextColor(40, 44, 52);
        doc.setFontSize(12);
        doc.text(`Condition: ${disease}`, 14, 40);

        // 3. Extract Table Data (The "Regex" way is safer)
        const rows = [];
        const lines = recommendation.split('\n');
        
        lines.forEach(line => {
            if (line.trim().startsWith('|') && !line.includes('---')) {
                const cols = line.split('|').map(c => c.trim()).filter(c => c !== "");
                // Only add if it's not the header row
                if (cols.length > 0 && !cols[0].toLowerCase().includes('ingredient')) {
                    rows.push(cols);
                }
            }
        });

        // 4. Generate the Table (Using the imported autoTable function)
        autoTable(doc, {
            startY: 50,
            head: [['Ingredient', 'Usage', 'Purpose']],
            body: rows,
            theme: 'grid',
            headStyles: { fillColor: [37, 99, 235] },
        });

        // 5. Finalize
        doc.save(`${disease}_Report.pdf`);
    } catch (error) {
        console.error("PDF Generation Error:", error);
        alert("Could not generate PDF. Please check the console for details.");
    }
};