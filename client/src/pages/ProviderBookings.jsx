import { useEffect, useState } from 'react'
import { api } from '../api/client'

export default function ProviderBookings() {
  const [rows, setRows] = useState([])
  useEffect(() => {
    api.get('/bookings/provider/me').then(r=> setRows(r.data)).catch(()=>{})
  }, [])
  return (
    <div style={{ padding: 24 }}>
      <h3>My Bookings (Provider)</h3>
      <table style={{ borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ border: '1px solid #ccc', padding: 6 }}>Date</th>
            <th style={{ border: '1px solid #ccc', padding: 6 }}>Amount</th>
            <th style={{ border: '1px solid #ccc', padding: 6 }}>Currency</th>
            <th style={{ border: '1px solid #ccc', padding: 6 }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(b => (
            <tr key={b._id}>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{new Date(b.createdAt).toLocaleString()}</td>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{b.amount}</td>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{b.currency}</td>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{b.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}


