const employee_id = 'ah111';

async function testWebhook() {
  const payload = {
    event: 'TASK_ASSIGNED',
    source: 'ASPIRE_TASK_PRO',
    task_id: 'TSK-00030',
    employee_id: employee_id,
    task_title: 'soon',
    task_description: 'This is a test task from Task Pro',
    assigned_by: 'Vivek Ravichandran',
    status: 'Pending',
    due_date: '2026-09-04',
    timestamp: new Date().toISOString()
  };

  try {
    const response = await fetch('http://localhost:3000/api/integrations/task-pro/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-task-sync-secret': 'AspireTaskLeadSync_2026_X9m4K7p2'
      },
      body: JSON.stringify(payload)
    });

    const text = await response.text();
    console.log('Status:', response.status);
    console.log('Response text:', text);
  } catch (error) {
    console.error('Error:', error);
  }
}

testWebhook();
