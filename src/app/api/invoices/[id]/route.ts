import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { writeAuditLog } from "@/app/lib/auditLog";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const body = await req.json();

    const existingInvoice = await prisma.invoice.findUnique({
      where: { id },
      select: {
        id: true,
        businessId: true,
        invoiceNo: true,
      },
    });

    if (!existingInvoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }
    
    // Convert dates back to DateTime if provided
    const updateData: any = { ...body };
    if (updateData.issueDate) updateData.issueDate = new Date(updateData.issueDate);
    if (updateData.dueDate) updateData.dueDate = new Date(updateData.dueDate);
    if (updateData.paidDate) updateData.paidDate = new Date(updateData.paidDate);
    if (updateData.amount) updateData.amount = parseFloat(updateData.amount);
    
    // Prevent updating specific relation or auto fields directly via update body
    delete updateData.id;
    delete updateData.invoiceNo;
    delete updateData.businessId;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    const updatedInvoice = await prisma.invoice.update({
      where: { id },
      data: updateData,
    });

    await writeAuditLog({
      businessId: existingInvoice.businessId,
      action: 'UPDATE',
      entity: 'Invoice',
      entityId: existingInvoice.id,
      detail: `แก้ไขใบแจ้งหนี้ ${existingInvoice.invoiceNo}`,
    });

    return NextResponse.json(updatedInvoice);
  } catch (error) {
    console.error("Update invoice error:", error);
    return NextResponse.json({ error: "Failed to update invoice" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;

    const existingInvoice = await prisma.invoice.findUnique({
      where: { id },
      select: {
        id: true,
        businessId: true,
        invoiceNo: true,
      },
    });

    if (!existingInvoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    await prisma.invoice.delete({
      where: { id },
    });

    await writeAuditLog({
      businessId: existingInvoice.businessId,
      action: 'DELETE',
      entity: 'Invoice',
      entityId: existingInvoice.id,
      detail: `ลบใบแจ้งหนี้ ${existingInvoice.invoiceNo}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete invoice error:", error);
    return NextResponse.json({ error: "Failed to delete invoice" }, { status: 500 });
  }
}
