import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PageLayout from '@/components/layout/PageLayout';
import EnhancedTableComponent from '@/components/shared/MainTableComponent';
import { CustomOnlyDateFilterComponent, DateFilterValue } from '@/components/shared/custom-only-date-filter';
import { CustomTextareaField } from '@/components/shared/text-field';
import apiClient from '@/api/client';
import toast from 'react-hot-toast';
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter } from '@nextui-org/react';
import { Button } from '@/components/ui/button';
import { Eye, FileCheck, FileX, Clock } from 'lucide-react';

export default function Prescriptions() {
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<'pending' | 'approved' | 'rejected'>('pending');
  
  const [dateFilter, setDateFilter] = useState<DateFilterValue>({
    active: 'all_time',
    start_date: null,
    end_date: null
  });
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  // Modals state
  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchPrescriptions = async () => {
    setIsLoading(true);
    try {
      // Fetch prescriptions filterable by status
      const response = await apiClient.get(`/tenant/prescriptions?status=${statusTab}&limit=100`);
      const data = response.data.success?.data?.prescriptions || response.data.data?.prescriptions || [];
      setPrescriptions(data);
    } catch (error) {
      console.error('Failed to fetch prescriptions:', error);
      toast.error('Failed to load prescriptions');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPrescriptions();
  }, [statusTab]);

  const handleApproveClick = (prescription: any) => {
    setSelectedPrescription(prescription);
    setIsApproveOpen(true);
  };

  const handleApproveConfirm = async () => {
    if (!selectedPrescription) return;
    setIsSubmitting(true);
    try {
      await apiClient.post(`/tenant/prescriptions/${selectedPrescription.id}/approve`);
      toast.success('Prescription approved successfully');
      setIsApproveOpen(false);
      setSelectedPrescription(null);
      fetchPrescriptions();
      
      // Dispatch custom event to notify sidebar to refresh pending count
      window.dispatchEvent(new CustomEvent('prescription-status-changed'));
    } catch (error) {
      console.error('Failed to approve prescription:', error);
      toast.error('Failed to approve prescription');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectClick = (prescription: any) => {
    setSelectedPrescription(prescription);
    setRejectReason('');
    setIsRejectOpen(true);
  };

  const handleRejectConfirm = async () => {
    if (!selectedPrescription || !rejectReason.trim()) return;
    setIsSubmitting(true);
    try {
      await apiClient.post(`/tenant/prescriptions/${selectedPrescription.id}/reject`, {
        notes: rejectReason.trim()
      });
      toast.success('Prescription rejected successfully');
      setIsRejectOpen(false);
      setSelectedPrescription(null);
      setRejectReason('');
      fetchPrescriptions();
      
      // Dispatch custom event to notify sidebar to refresh pending count
      window.dispatchEvent(new CustomEvent('prescription-status-changed'));
    } catch (error) {
      console.error('Failed to reject prescription:', error);
      toast.error('Failed to reject prescription');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Frontend filtering by date range and search query
  const filteredPrescriptions = prescriptions.filter((p: any) => {
    // Search query filter
    const matchesSearch = 
      p.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.customer_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.order_number && p.order_number.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    // Date range filter
    if (dateFilter.start_date) {
      const pDate = new Date(p.date_created);
      const start = new Date(dateFilter.start_date);
      start.setHours(0, 0, 0, 0);
      
      const end = dateFilter.end_date ? new Date(dateFilter.end_date) : new Date(start);
      end.setHours(23, 59, 59, 999);
      
      return pDate >= start && pDate <= end;
    }

    return true;
  });

  const columns = [
    { key: 'customer', label: 'Customer Name' },
    { key: 'order', label: 'Order ID' },
    { key: 'image', label: 'Prescription Image' },
    { key: 'date', label: 'Submitted At' },
    { key: 'status', label: 'Status' },
    { key: 'actions', label: 'Actions' }
  ];

  const rows = filteredPrescriptions.map((p: any) => {
    return {
      id: p.id,
      customer: (
        <div>
          <div className="font-semibold text-foreground text-sm leading-snug">{p.customer_name}</div>
          <div className="text-xs text-muted-foreground">{p.customer_email}</div>
        </div>
      ),
      order: p.order_number ? (
        <Link 
          to="/ecommerce/orders" 
          state={{ search: p.order_number }}
          className="font-mono font-bold text-primary hover:underline text-sm"
        >
          {p.order_number}
        </Link>
      ) : (
        <span className="text-muted-foreground text-xs">—</span>
      ),
      image: (
        <div 
          className="relative h-12 w-12 overflow-hidden rounded-lg border border-border bg-muted/30 cursor-pointer group shadow-sm flex items-center justify-center"
          onClick={() => setSelectedImage(p.image_url)}
          title="Click to view full-size"
        >
          <img 
            src={p.image_url} 
            alt="Prescription thumbnail" 
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110" 
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Eye className="w-4 h-4 text-white" />
          </div>
        </div>
      ),
      date: (
        <span className="text-muted-foreground text-sm font-medium">
          {new Date(p.date_created).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}
        </span>
      ),
      status: (
        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold capitalize ${
          p.status === 'approved' 
            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' 
            : p.status === 'rejected'
              ? 'bg-destructive/10 text-destructive border border-destructive/20'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
        }`}>
          {p.status === 'approved' && <FileCheck className="w-3.5 h-3.5" />}
          {p.status === 'rejected' && <FileX className="w-3.5 h-3.5" />}
          {p.status === 'pending' && <Clock className="w-3.5 h-3.5 animate-pulse" />}
          {p.status}
        </span>
      ),
      actions: p.status === 'pending' ? (
        <div className="flex gap-2">
          <Button 
            size="sm" 
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold h-8 rounded-lg text-xs"
            onClick={() => handleApproveClick(p)}
          >
            Approve
          </Button>
          <Button 
            size="sm" 
            variant="destructive"
            className="h-8 rounded-lg text-xs font-bold"
            onClick={() => handleRejectClick(p)}
          >
            Reject
          </Button>
        </div>
      ) : (
        <div className="text-xs text-muted-foreground max-w-[180px] truncate" title={p.review_notes || ''}>
          {p.status === 'rejected' && p.review_notes ? `Reason: ${p.review_notes}` : '—'}
        </div>
      )
    };
  });

  return (
    <PageLayout title="Prescriptions">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        {/* Toggle TABS */}
        <div className="flex bg-muted p-1.5 rounded-xl border border-border/50 max-w-sm w-full sm:w-auto">
          {[
            { value: 'pending', label: 'Pending' },
            { value: 'approved', label: 'Approved' },
            { value: 'rejected', label: 'Rejected' }
          ].map(option => (
            <button
              key={option.value}
              type="button"
              onClick={() => setStatusTab(option.value as any)}
              className={`flex-1 py-2 px-6 text-xs font-bold rounded-lg transition-all text-center ${
                statusTab === option.value
                  ? 'bg-background shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Date Filter */}
        <CustomOnlyDateFilterComponent 
          value={dateFilter} 
          onChange={(val) => setDateFilter(val)} 
          defaultDate="all_time"
        />
      </div>

      <EnhancedTableComponent
        columns={columns}
        rows={rows}
        isLoading={isLoading}
        title="Prescription Submissions"
        showSearch={true}
        searchPlaceholder="Search customer or order #..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        showFilter={false}
        showAddButton={false}
        onRefresh={fetchPrescriptions}
      />

      {/* Lightbox Modal */}
      {selectedImage && (
        <Modal 
          isOpen={!!selectedImage} 
          onOpenChange={() => setSelectedImage(null)}
          size="2xl"
          classNames={{
            base: "bg-transparent shadow-none border-none",
            closeButton: "bg-white/10 hover:bg-white/20 text-white transition-colors border border-white/10"
          }}
        >
          <ModalContent>
            <ModalBody className="p-0 flex justify-center items-center">
              <img 
                src={selectedImage} 
                alt="Full Prescription" 
                className="max-h-[85vh] max-w-full object-contain rounded-xl shadow-2xl border border-white/10" 
              />
            </ModalBody>
          </ModalContent>
        </Modal>
      )}

      {/* Approve Confirm Modal */}
      <Modal isOpen={isApproveOpen} onOpenChange={setIsApproveOpen} size="md">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="font-bold text-foreground">Approve Prescription</ModalHeader>
              <ModalBody>
                <p className="text-sm text-muted-foreground">
                  Are you sure you want to approve this prescription? This will confirm the linked order and notify the customer.
                </p>
              </ModalBody>
              <ModalFooter className="gap-3">
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button 
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6" 
                  onClick={handleApproveConfirm}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Approving...' : 'Yes, Approve'}
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* Reject Modal */}
      <Modal isOpen={isRejectOpen} onOpenChange={setIsRejectOpen} size="md">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="font-bold text-foreground">Reject Prescription</ModalHeader>
              <ModalBody className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Please provide a reason for rejecting this prescription. This reason will be visible to the customer.
                </p>
                <CustomTextareaField
                  label="Rejection Reason"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Prescription image is blurry, or has expired."
                  required
                />
              </ModalBody>
              <ModalFooter className="gap-3">
                <Button variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button 
                  className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-bold px-6" 
                  onClick={handleRejectConfirm}
                  disabled={isSubmitting || !rejectReason.trim()}
                >
                  {isSubmitting ? 'Rejecting...' : 'Reject Prescription'}
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </PageLayout>
  );
}
