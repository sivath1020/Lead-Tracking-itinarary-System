import os, re

files = [
    'app/dashboard/users/[id]/edit/page.tsx',
    'app/dashboard/users/new/page.tsx',
    'app/components/dashboards/TeamLeaderDashboard.tsx',
    'app/dashboard/reports/page.tsx',
    'app/dashboard/leads/new/page.tsx',
    'app/dashboard/leads/[id]/page.tsx',
    'app/dashboard/leads/[id]/edit/page.tsx',
    'app/dashboard/branches/[id]/edit/page.tsx',
    'app/dashboard/branches/new/page.tsx'
]

for file in files:
    if not os.path.exists(file): continue
    with open(file, 'r', encoding='utf-8') as f:
        content = f.read()
    
    if 'useToast' not in content:
        content = re.sub(r'(import.*?;?\n)', r'\1import { useToast } from "@/app/components/ToastProvider";\n', content, count=1)
    
    if 'const { success, error: toastError, warning } = useToast();' not in content:
        content = re.sub(r'(export default function [^\(]+\([^\)]*\)\s*\{)', r'\1\n  const { success, error: toastError, warning } = useToast();', content, count=1)

    content = re.sub(r'alert\(\s*\"User deleted successfully\.\"\s*\)', 'success("User deleted successfully.")', content)
    content = re.sub(r'alert\(\s*\"User updated successfully\"\s*\)', 'success("User updated successfully")', content)
    content = re.sub(r'alert\(\s*\"User created successfully\"\s*\)', 'success("User created successfully")', content)
    content = re.sub(r'alert\(\s*\"Leads assigned successfully\"\s*\)', 'success("Leads assigned successfully")', content)
    content = re.sub(r'alert\(\s*err\.message\s*\)', 'toastError(err.message)', content)
    content = re.sub(r'alert\(\s*error\.message\s*\)', 'toastError(error.message)', content)
    content = re.sub(r'return alert\(\"No employee data to export\"\)', 'return warning("No employee data to export")', content)
    content = re.sub(r'alert\(\"Error exporting assigned leads\.\"\)', 'toastError("Error exporting assigned leads.")', content)
    content = re.sub(r'alert\(`Please enter the age of Child \$\{i \+ 1\}\.`\)', 'warning(`Please enter the age of Child ${i + 1}.`)', content)
    content = re.sub(r'alert\(`Please enter a valid age for Child \$\{i \+ 1\}\.`\)', 'warning(`Please enter a valid age for Child ${i + 1}.`)', content)
    content = re.sub(r'alert\(\s*\"Lead created successfully\"\s*\)', 'success("Lead created successfully")', content)
    content = re.sub(r'alert\(\s*\"Lead deleted successfully\"\s*\)', 'success("Lead deleted successfully")', content)
    content = re.sub(r'alert\(\s*\"Please select a lead status\.\"\s*\)', 'warning("Please select a lead status.")', content)
    content = re.sub(r'alert\(\s*\"Follow-up saved successfully!\"\s*\)', 'success("Follow-up saved successfully!")', content)
    content = re.sub(r'alert\(\s*\"Remark deleted successfully\.\"\s*\)', 'success("Remark deleted successfully.")', content)
    content = re.sub(r'alert\(\s*\"Lead updated successfully\"\s*\)', 'success("Lead updated successfully")', content)
    content = re.sub(r'alert\(\s*\"Branch updated successfully\"\s*\)', 'success("Branch updated successfully")', content)
    content = re.sub(r'alert\(\s*\"Branch created successfully\"\s*\)', 'success("Branch created successfully")', content)
    
    with open(file, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f'Updated {file}')
