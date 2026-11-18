import io
import csv
from datetime import datetime, timezone
from typing import Dict, Any, List

from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
    HRFlowable,
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

from app.models.entities import LoadingSession
from app.services.calculation_service import (
    calculate_session_metrics,
    validate_loading_session,
    SessionMetrics,
    FullValidationReport,
)
from app.services import session_service


def generate_pdf_manifest(session: LoadingSession) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=15 * mm,
        bottomMargin=15 * mm,
    )

    truck = session.truck_snapshot or {}
    items_data = [session_service.serialize_item_for_calc(it) for it in session.items]
    report = validate_loading_session(truck, items_data)
    metrics = report.metrics

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=16,
        leading=20,
        textColor=colors.HexColor('#0f172a'),
        alignment=0,
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#475569'),
    )
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#1e3a8a'),
        spaceBefore=8,
        spaceAfter=4,
    )
    body_style = ParagraphStyle(
        'TableBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#1e293b'),
    )
    bold_body_style = ParagraphStyle(
        'BoldBody',
        parent=body_style,
        fontName='Helvetica-Bold',
    )

    elements = []

    # 1. Header & Company Identity
    elements.append(Paragraph("PT. INDO MULTI JAYA STEEL", title_style))
    elements.append(Paragraph("OFFICIAL VEHICLE LOADING MANIFEST & DISPATCH ADVICE", subtitle_style))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#1e3a8a'), spaceAfter=8, spaceBefore=4))

    # 2. Session & Vehicle Metadata Box
    created_str = session.created_at.strftime("%d %b %Y, %H:%M UTC") if session.created_at else "-"
    meta_table_data = [
        [
            Paragraph("<b>Session Number:</b>", body_style),
            Paragraph(f"<font color='#0284c7'><b>{session.session_number}</b></font>", body_style),
            Paragraph("<b>Dispatch Date:</b>", body_style),
            Paragraph(created_str, body_style),
        ],
        [
            Paragraph("<b>Target Truck:</b>", body_style),
            Paragraph(f"{truck.get('name', 'Custom Truck')} ({truck.get('code', '-')})", body_style),
            Paragraph("<b>Loading Mode:</b>", body_style),
            Paragraph(session.mode.upper(), body_style),
        ],
        [
            Paragraph("<b>Bed Dimensions:</b>", body_style),
            Paragraph(f"{truck.get('bed_length_mm', 0):,} × {truck.get('bed_width_mm', 0):,} × {truck.get('usable_loading_height_mm', 0):,} mm", body_style),
            Paragraph("<b>Session Status:</b>", body_style),
            Paragraph(f"<b>{session.status.upper()}</b>", body_style),
        ],
    ]
    meta_table = Table(meta_table_data, colWidths=[32 * mm, 60 * mm, 32 * mm, 56 * mm])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 8))

    # 3. Authoritative Summary Metrics & CoG
    elements.append(Paragraph("1. AUTHORITATIVE WEIGHT & CENTER OF GRAVITY (CoG) SUMMARY", section_heading))
    cog = metrics.center_of_gravity
    summary_data = [
        [
            Paragraph("<b>Total Loaded Pieces:</b>", body_style),
            Paragraph(f"{metrics.total_pieces} pcs", bold_body_style),
            Paragraph("<b>Center of Gravity X (Longitudinal):</b>", body_style),
            Paragraph(f"{cog.x_mm:,.1f} mm ({cog.longitudinal_balance_pct}%)", bold_body_style),
        ],
        [
            Paragraph("<b>Total Cargo Mass:</b>", body_style),
            Paragraph(f"{metrics.total_cargo_mass_kg:,.1f} kg", bold_body_style),
            Paragraph("<b>Center of Gravity Y (Lateral):</b>", body_style),
            Paragraph(f"{cog.y_mm:,.1f} mm ({cog.lateral_balance_pct}%)", bold_body_style),
        ],
        [
            Paragraph("<b>Truck Max Payload Limit:</b>", body_style),
            Paragraph(f"{metrics.max_payload_kg:,.1f} kg", body_style),
            Paragraph("<b>Center of Gravity Z (Height):</b>", body_style),
            Paragraph(f"{cog.z_mm:,.1f} mm", body_style),
        ],
        [
            Paragraph("<b>Remaining Payload Margin:</b>", body_style),
            Paragraph(f"{metrics.remaining_payload_kg:,.1f} kg", bold_body_style),
            Paragraph("<b>Payload Utilization:</b>", body_style),
            Paragraph(f"{metrics.payload_utilization_pct:.1f}%", bold_body_style),
        ],
        [
            Paragraph("<b>Occupied Volume:</b>", body_style),
            Paragraph(f"{metrics.occupied_volume_m3:.2f} m³ ({metrics.volume_utilization_pct:.1f}% of envelope)", body_style),
            Paragraph("<b>Vertical Layers:</b>", body_style),
            Paragraph(f"{metrics.layers_count} Layer(s)", body_style),
        ],
    ]
    summary_table = Table(summary_data, colWidths=[48 * mm, 42 * mm, 54 * mm, 36 * mm])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f1f5f9')),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#94a3b8')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 8))

    # 4. Itemized Product Breakdown Table
    elements.append(Paragraph("2. ITEMIZED STEEL PRODUCT LOADING BREAKDOWN", section_heading))
    item_rows = [
        [
            Paragraph("<b>#</b>", bold_body_style),
            Paragraph("<b>SKU</b>", bold_body_style),
            Paragraph("<b>Product Description</b>", bold_body_style),
            Paragraph("<b>Qty</b>", bold_body_style),
            Paragraph("<b>Unit Wt (kg)</b>", bold_body_style),
            Paragraph("<b>Total Wt (kg)</b>", bold_body_style),
            Paragraph("<b>% Load</b>", bold_body_style),
        ]
    ]

    for idx, item in enumerate(metrics.product_breakdown, start=1):
        unit_wt = round(item["mass_kg"] / item["count"], 1) if item["count"] > 0 else 0.0
        item_rows.append([
            Paragraph(str(idx), body_style),
            Paragraph(item["sku"], body_style),
            Paragraph(item["name"], body_style),
            Paragraph(str(item["count"]), body_style),
            Paragraph(str(unit_wt), body_style),
            Paragraph(f"{item['mass_kg']:,.1f}", body_style),
            Paragraph(f"{item['percentage']:.1f}%", body_style),
        ])

    items_table = Table(item_rows, colWidths=[8 * mm, 32 * mm, 62 * mm, 14 * mm, 22 * mm, 24 * mm, 18 * mm])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e293b')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f8fafc')]),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ('ALIGN', (3, 0), (-1, -1), 'RIGHT'),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 8))

    # 5. Validation & Regulatory Compliance Checks
    elements.append(Paragraph("3. LOADING VALIDATION & PHYSICAL SAFETY CHECKS", section_heading))
    val_rows = [
        [
            Paragraph("<b>Inspection Parameter</b>", bold_body_style),
            Paragraph("<b>Status</b>", bold_body_style),
            Paragraph("<b>Authoritative Findings</b>", bold_body_style),
        ]
    ]

    for c in report.checks:
        status_color = "#16a34a" if c.status == "VALID" else ("#ea580c" if c.status == "WARNING" else "#b45309")
        val_rows.append([
            Paragraph(f"<b>{c.check_name}</b>", body_style),
            Paragraph(f"<font color='{status_color}'><b>{c.status}</b></font>", body_style),
            Paragraph(c.details, body_style),
        ])

    val_table = Table(val_rows, colWidths=[45 * mm, 30 * mm, 105 * mm])
    val_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#334155')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f8fafc')]),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ]))
    elements.append(val_table)
    elements.append(Spacer(1, 14))

    # 6. Operational Sign-off Block
    sign_data = [
        [
            Paragraph("<b>Prepared By:</b><br/><br/><br/>_____________________<br/>Warehouse Loadmaster", body_style),
            Paragraph("<b>Verified By:</b><br/><br/><br/>_____________________<br/>Safety & QA Inspector", body_style),
            Paragraph("<b>Acknowledged By:</b><br/><br/><br/>_____________________<br/>Fleet Driver / Transporter", body_style),
        ]
    ]
    sign_table = Table(sign_data, colWidths=[60 * mm, 60 * mm, 60 * mm])
    sign_table.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#94a3b8')),
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(KeepTogether(sign_table))

    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes


def generate_xlsx_loadsheet(session: LoadingSession) -> bytes:
    wb = openpyxl.Workbook()
    truck = session.truck_snapshot or {}
    items_data = [session_service.serialize_item_for_calc(it) for it in session.items]
    report = validate_loading_session(truck, items_data)
    metrics = report.metrics
    cog = metrics.center_of_gravity

    # Tab 1: Manifest Summary
    ws_summary = wb.active
    ws_summary.title = "Dispatch Summary"

    # Tab styles
    header_fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
    header_font = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
    sub_font = Font(name="Calibri", size=10, bold=True, color="1E3A8A")
    regular_font = Font(name="Calibri", size=10)
    bold_font = Font(name="Calibri", size=10, bold=True)
    border_thin = Border(
        left=Side(style='thin', color='CBD5E1'),
        right=Side(style='thin', color='CBD5E1'),
        top=Side(style='thin', color='CBD5E1'),
        bottom=Side(style='thin', color='CBD5E1')
    )

    ws_summary.merge_cells("A1:F1")
    ws_summary["A1"] = "PT. INDO MULTI JAYA STEEL - LOADING DISPATCH REPORT"
    ws_summary["A1"].font = header_font
    ws_summary["A1"].fill = header_fill
    ws_summary["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws_summary.row_dimensions[1].height = 28

    meta_rows = [
        ("Session Number", session.session_number, "Dispatch Status", session.status.upper()),
        ("Target Truck", truck.get("name", "Custom Truck"), "Truck Code", truck.get("code", "-")),
        ("Usable Bed Dimensions", f"{truck.get('bed_length_mm', 0):,} × {truck.get('bed_width_mm', 0):,} × {truck.get('usable_loading_height_mm', 0):,} mm", "Mode", session.mode.upper()),
        ("Total Cargo Mass", f"{metrics.total_cargo_mass_kg:,.1f} kg", "Payload Capacity", f"{metrics.max_payload_kg:,.1f} kg"),
        ("Remaining Payload", f"{metrics.remaining_payload_kg:,.1f} kg", "Payload Utilization", f"{metrics.payload_utilization_pct:.1f}%"),
        ("Center of Gravity X", f"{cog.x_mm:,.1f} mm ({cog.longitudinal_balance_pct}%)", "Center of Gravity Y", f"{cog.y_mm:,.1f} mm ({cog.lateral_balance_pct}%)"),
        ("Occupied Volume", f"{metrics.occupied_volume_m3:.2f} m³", "Volume Utilization", f"{metrics.volume_utilization_pct:.1f}%"),
        ("Total Pieces Loaded", f"{metrics.total_pieces} pcs", "Layers Count", f"{metrics.layers_count}"),
    ]

    for r_idx, row in enumerate(meta_rows, start=3):
        ws_summary[f"A{r_idx}"] = row[0]
        ws_summary[f"A{r_idx}"].font = bold_font
        ws_summary[f"B{r_idx}"] = row[1]
        ws_summary[f"B{r_idx}"].font = regular_font
        ws_summary[f"D{r_idx}"] = row[2]
        ws_summary[f"D{r_idx}"].font = bold_font
        ws_summary[f"E{r_idx}"] = row[3]
        ws_summary[f"E{r_idx}"].font = regular_font

    # Breakdown header
    start_breakdown = 12
    ws_summary[f"A{start_breakdown}"] = "SKU"
    ws_summary[f"B{start_breakdown}"] = "Product Name"
    ws_summary[f"C{start_breakdown}"] = "Loaded Quantity"
    ws_summary[f"D{start_breakdown}"] = "Unit Weight (kg)"
    ws_summary[f"E{start_breakdown}"] = "Total Mass (kg)"
    ws_summary[f"F{start_breakdown}"] = "% Total Load"

    for col in ["A", "B", "C", "D", "E", "F"]:
        cell = ws_summary[f"{col}{start_breakdown}"]
        cell.font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
        cell.fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid")
        cell.alignment = Alignment(horizontal="center" if col not in ["A", "B"] else "left")

    for i, it in enumerate(metrics.product_breakdown, start=start_breakdown + 1):
        unit_w = round(it["mass_kg"] / it["count"], 1) if it["count"] > 0 else 0.0
        ws_summary[f"A{i}"] = it["sku"]
        ws_summary[f"B{i}"] = it["name"]
        ws_summary[f"C{i}"] = it["count"]
        ws_summary[f"D{i}"] = unit_w
        ws_summary[f"E{i}"] = it["mass_kg"]
        ws_summary[f"F{i}"] = f"{it['percentage']:.1f}%"
        for col in ["A", "B", "C", "D", "E", "F"]:
            ws_summary[f"{col}{i}"].border = border_thin

    # Tab 2: Individual 3D Placement Coordinates
    ws_items = wb.create_sheet(title="Item Placements 3D")
    item_cols = ["Index", "SKU", "Product Name", "X (mm)", "Y (mm)", "Z (mm)", "Rotation", "Quantity", "Weight (kg)"]
    for c_idx, h in enumerate(item_cols, start=1):
        cell = ws_items.cell(row=1, column=c_idx, value=h)
        cell.font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
        cell.fill = header_fill

    for idx, item in enumerate(session.items, start=2):
        p = item.product_snapshot or {}
        ws_items.cell(row=idx, column=1, value=idx - 1)
        ws_items.cell(row=idx, column=2, value=p.get("sku", "-"))
        ws_items.cell(row=idx, column=3, value=p.get("name", "-"))
        ws_items.cell(row=idx, column=4, value=item.position_x_mm)
        ws_items.cell(row=idx, column=5, value=item.position_y_mm)
        ws_items.cell(row=idx, column=6, value=item.position_z_mm)
        ws_items.cell(row=idx, column=7, value=item.rotation_code)
        ws_items.cell(row=idx, column=8, value=item.quantity)
        ws_items.cell(row=idx, column=9, value=round(float(p.get("weight_per_piece_kg", 0.0)) * item.quantity, 1))

    # Auto-adjust column widths
    from openpyxl.utils import get_column_letter
    for sheet in [ws_summary, ws_items]:
        for col_idx in range(1, sheet.max_column + 1):
            col_letter = get_column_letter(col_idx)
            max_len = 0
            for row_idx in range(1, sheet.max_row + 1):
                val_str = str(sheet.cell(row=row_idx, column=col_idx).value or '')
                if len(val_str) > max_len and len(val_str) < 60:
                    max_len = len(val_str)
            sheet.column_dimensions[col_letter].width = max(max_len + 3, 12)

    buffer = io.BytesIO()
    wb.save(buffer)
    xlsx_bytes = buffer.getvalue()
    buffer.close()
    return xlsx_bytes


def generate_csv_loadsheet(session: LoadingSession) -> str:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Session Number", session.session_number])
    writer.writerow(["Truck Code", session.truck_snapshot.get("code")])
    writer.writerow([])
    writer.writerow(["Index", "SKU", "Product Name", "Position X (mm)", "Position Y (mm)", "Position Z (mm)", "Rotation", "Quantity", "Weight (kg)"])

    for idx, item in enumerate(session.items, start=1):
        p = item.product_snapshot or {}
        writer.writerow([
            idx,
            p.get("sku", ""),
            p.get("name", ""),
            item.position_x_mm,
            item.position_y_mm,
            item.position_z_mm,
            item.rotation_code,
            item.quantity,
            round(float(p.get("weight_per_piece_kg", 0.0)) * item.quantity, 1),
        ])

    return output.getvalue()
