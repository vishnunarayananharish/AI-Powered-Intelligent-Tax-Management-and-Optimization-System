from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

def generate_pdf(doc_type):
    print(f"\n--- Create {doc_type.upper()} PDF ---")

    source_or_category = input("Enter Source/Category: ")
    amount = input("Enter Amount: ")
    date = input("Enter Date (YYYY-MM-DD): ")

    filename = f"{doc_type}_report.pdf"

    # Create PDF
    doc = SimpleDocTemplate(filename)
    styles = getSampleStyleSheet()

    content = []

    # Title
    content.append(Paragraph(f"<b>{doc_type.upper()} REPORT</b>", styles['Title']))
    content.append(Spacer(1, 20))

    # Body
    label = "Source" if doc_type == "income" else "Category"

    content.append(Paragraph(f"{label}: {source_or_category}", styles['Normal']))
    content.append(Spacer(1, 10))

    content.append(Paragraph(f"Amount: {amount}", styles['Normal']))
    content.append(Spacer(1, 10))

    content.append(Paragraph(f"Date: {date}", styles['Normal']))
    content.append(Spacer(1, 10))

    # Build PDF
    doc.build(content)

    print(f"\n✅ PDF generated: {filename}")


# MENU
print("1. Generate Income PDF")
print("2. Generate Expense PDF")

choice = input("Select option: ")

if choice == "1":
    generate_pdf("income")
elif choice == "2":
    generate_pdf("expense")
else:
    print("Invalid choice")