"use client";

import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import Swal from "sweetalert2";
import * as XLSX from "xlsx";

type ParsedTemplateRow = Record<string, string>;

type Props = {
  open: boolean;
  title: string;
  subtitle: string;
  requiredColumns: string[];
  columnAliases?: Record<string, string[]>;
  templateFileName: string;
  templateDownloadUrl?: string;
  templateSampleRows: ParsedTemplateRow[];
  onClose: () => void;
  onImportRows: (rows: ParsedTemplateRow[]) => Promise<void>;
};

function normalizeCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function normalizeHeader(value: string): string {
  return value.replace(/\s+/g, "").toLowerCase();
}

function parseFileExtension(name: string): string {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

export default function TemplateImportModal({
  open,
  title,
  subtitle,
  requiredColumns,
  columnAliases,
  templateFileName,
  templateDownloadUrl,
  templateSampleRows,
  onClose,
  onImportRows,
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    if (isImporting) return;
    setSelectedFile(null);
    setIsImporting(false);
    onClose();
  };

  const handleFile = (file?: File) => {
    if (!file) return;
    const ext = parseFileExtension(file.name);
    if (!["xlsx", "xls", "csv"].includes(ext)) {
      Swal.fire({
        icon: "warning",
        title: "รูปแบบไฟล์ไม่รองรับ",
        text: "รองรับเฉพาะไฟล์ .xlsx, .xls, .csv",
      });
      return;
    }
    setSelectedFile(file);
  };

  const downloadTemplate = () => {
    if (templateDownloadUrl) {
      const link = document.createElement("a");
      link.href = templateDownloadUrl;
      link.download = templateFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(templateSampleRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Template");
    XLSX.writeFile(workbook, templateFileName);
  };

  const parseRows = async (): Promise<ParsedTemplateRow[]> => {
    if (!selectedFile) throw new Error("กรุณาเลือกไฟล์ก่อน");

    const buffer = await selectedFile.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) throw new Error("ไม่พบชีตในไฟล์");

    const sheet = workbook.Sheets[sheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: false,
      defval: "",
    });

    if (matrix.length === 0) {
      throw new Error("ไม่พบข้อมูลในไฟล์");
    }

    const aliasMap = new Map<string, string[]>();
    for (const canonical of requiredColumns) {
      const aliases = [canonical, ...(columnAliases?.[canonical] ?? [])]
        .map((v) => normalizeHeader(normalizeCell(v)))
        .filter(Boolean);
      aliasMap.set(canonical, aliases);
    }

    // รองรับไฟล์ที่มีหัวเรื่องด้านบน โดยไล่หาแถว header ที่ตรงเงื่อนไขใน 10 แถวแรก
    const maxScan = Math.min(matrix.length, 10);
    let headerRowIndex = -1;
    for (let i = 0; i < maxScan; i += 1) {
      const normalized = (matrix[i] ?? []).map((cell) => normalizeHeader(normalizeCell(cell)));
      const matchedAll = requiredColumns.every((canonical) => {
        const aliases = aliasMap.get(canonical) ?? [];
        return aliases.some((alias) => normalized.includes(alias));
      });
      if (matchedAll) {
        headerRowIndex = i;
        break;
      }
    }

    if (headerRowIndex === -1) {
      throw new Error("ไม่พบแถวหัวคอลัมน์ที่ตรงกับเทมเพลต");
    }

    const headerRow = (matrix[headerRowIndex] ?? []).map((cell) => normalizeCell(cell));
    const headerRowNormalized = headerRow.map((v) => normalizeHeader(v));

    const columnIndexes = new Map<string, number>();
    for (const canonical of requiredColumns) {
      const aliases = aliasMap.get(canonical) ?? [];
      const index = headerRowNormalized.findIndex((head) => aliases.includes(head));
      if (index === -1) {
        throw new Error(`ไฟล์ไม่ตรงเทมเพลต: ขาดคอลัมน์ ${canonical}`);
      }
      columnIndexes.set(canonical, index);
    }

    const parsedRows: ParsedTemplateRow[] = [];
    for (let i = headerRowIndex + 1; i < matrix.length; i += 1) {
      const row = matrix[i] ?? [];
      const parsed: ParsedTemplateRow = {};

      for (const canonical of requiredColumns) {
        const idx = columnIndexes.get(canonical);
        parsed[canonical] = idx === undefined ? "" : normalizeCell(row[idx]);
      }

      // เก็บคอลัมน์อื่นๆ ด้วย เผื่อมี optional columns ในไฟล์
      headerRow.forEach((header, index) => {
        const key = normalizeCell(header);
        if (!key) return;
        if (parsed[key] !== undefined) return;
        parsed[key] = normalizeCell(row[index]);
      });

      const hasAnyValue = Object.values(parsed).some((v) => normalizeCell(v) !== "");
      if (hasAnyValue) parsedRows.push(parsed);
    }

    if (parsedRows.length === 0) {
      throw new Error("ไม่พบข้อมูลในไฟล์");
    }

    return parsedRows;
  };

  const handleImport = async () => {
    try {
      setIsImporting(true);
      const rows = await parseRows();
      await onImportRows(rows);
      handleClose();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "นำเข้าไม่สำเร็จ",
        text: error instanceof Error ? error.message : "ไม่สามารถอ่านไฟล์ได้",
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-1200 flex items-center justify-center bg-black/40 p-4"
      onClick={() => {
        if (!isImporting) handleClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>
          <button
            onClick={handleClose}
            disabled={isImporting}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="ปิด"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4">
            <p className="text-sm font-semibold text-cyan-900">ขั้นตอน</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm text-cyan-900/90">
              <li>ดาวน์โหลดเทมเพลตและกรอกข้อมูลให้ครบตามคอลัมน์</li>
              <li>
                กรอกข้อมูลตามรูปแบบ: วันที่ใช้ <span className="font-semibold">31/03/2026</span> หรือ <span className="font-semibold">31/03/2569</span>,
                จำนวนเงินใช้ตัวเลขล้วน เช่น <span className="font-semibold">15000</span>
              </li>
              <li>บันทึกเป็นไฟล์ .xlsx, .xls หรือ .csv</li>
              <li>ลากไฟล์มาวางหรือคลิกเลือกไฟล์ แล้วกดนำเข้า</li>
            </ol>
          </div>

          {templateSampleRows.length > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm font-semibold text-emerald-900">ตัวอย่างการกรอกใน Excel</p>
              <p className="mt-1 text-xs text-emerald-900/80">ใส่ข้อมูลตามหัวคอลัมน์ตามตัวอย่างนี้ได้เลย</p>
              <div className="mt-3 overflow-x-auto rounded-xl border border-emerald-200 bg-white">
                <table className="w-full text-xs">
                  <thead className="bg-emerald-50 text-emerald-900">
                    <tr>
                      {Object.keys(templateSampleRows[0]).map((key) => (
                        <th key={key} className="whitespace-nowrap px-3 py-2 text-left font-semibold">
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-emerald-100 text-slate-700">
                      {Object.values(templateSampleRows[0]).map((value, index) => (
                        <td key={index} className="whitespace-nowrap px-3 py-2">
                          {value}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="text-xs text-slate-600">
              คอลัมน์ที่ต้องมี: <span className="font-semibold">{requiredColumns.join(", ")}</span>
            </div>
            <button
              onClick={downloadTemplate}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Download size={15} /> โหลดเทมเพลต
            </button>
          </div>

          <div
            onClick={(event) => {
              event.stopPropagation();
              if (!isImporting) inputRef.current?.click();
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              handleFile(event.dataTransfer.files?.[0]);
            }}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${
              selectedFile
                ? "border-emerald-300 bg-emerald-50"
                : "border-slate-300 bg-slate-50 hover:border-cyan-400 hover:bg-cyan-50"
            } ${isImporting ? "pointer-events-none opacity-70" : ""}`}
          >
            <div className="mx-auto grid w-fit place-items-center gap-2">
              <FileSpreadsheet className={selectedFile ? "text-emerald-600" : "text-slate-400"} size={28} />
              <p className="text-sm text-slate-600">
                {selectedFile ? (
                  <span className="font-semibold text-emerald-700">{selectedFile.name}</span>
                ) : (
                  <>
                    ลากไฟล์มาวาง หรือ <span className="font-semibold text-cyan-700 underline">คลิกเพื่อเลือกไฟล์</span>
                  </>
                )}
              </p>
              <p className="text-xs text-slate-500">รองรับ .xlsx, .xls, .csv</p>
              {isImporting && <p className="text-xs font-semibold text-cyan-700">กำลังนำเข้าข้อมูล กรุณารอสักครู่...</p>}
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 p-5">
          <button
            onClick={handleClose}
            disabled={isImporting}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleImport}
            disabled={isImporting || !selectedFile}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isImporting && <Loader2 size={14} className="animate-spin" />}
            <Upload size={14} />
            นำเข้าข้อมูล
          </button>
        </div>
      </div>
    </div>
  );
}
