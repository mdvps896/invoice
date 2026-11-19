// app/(User)/dashboard/invoices/create/page.jsx
import { Suspense } from 'react'
import CreateInvoice from './CreateInvoice'

export default function CreateInvoicePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CreateInvoice />
    </Suspense>
  )
}