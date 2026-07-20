import fs from 'fs';
import pdfParse from '@cedrugs/pdf-parse';

export async function parsePDF(filePath) {
    try {
        const dataBuffer = fs.readFileSync(filePath);
        const pdfData = await pdfParse(dataBuffer);
        return pdfData.text;
    } catch (error) {
        console.error('❌ PDF parsing error:', error);
        throw error;
    }
}