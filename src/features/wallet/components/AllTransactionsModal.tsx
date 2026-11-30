import React, { useState, useEffect } from "react";
import { ModalWrapper } from "@/components/common";
import { Button } from "@/components/ui/button";
import { useGetTransactionsQuery } from "../api/walletApi";
import type { WalletTransaction } from "../types";
import { WalletTransactionItem } from "./WalletTransactionItem";

export interface AllTransactionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currencySymbol?: string;
}

const pageSize = 10;

export const AllTransactionsModal: React.FC<AllTransactionsModalProps> = ({
  isOpen,
  onClose,
  currencySymbol = "₹",
}) => {
  const [offset, setOffset] = useState(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const { currentData, isFetching, isError, refetch } = useGetTransactionsQuery(
    { limit: pageSize + 1, offset },
    { skip: !isOpen },
  );

  useEffect(() => {
    if (!isOpen) {
      setOffset(0);
      setTransactions([]);
      setHasMore(true);
      return;
    }
    if (!currentData) return;
    const nextPage = currentData.slice(0, pageSize);
    setTransactions((previous) => offset === 0
      ? nextPage
      : [...previous, ...nextPage.filter((item) => !previous.some((existing) => existing.id === item.id))]);
    setHasMore(currentData.length > pageSize);
  }, [currentData, isOpen, offset]);

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="All Transactions"
      description="Transaction statement and payment history, loaded 10 at a time."
      size="lg"
      footer={
        transactions.length > 0 || isError ? (
          <div className="flex w-full items-center justify-between gap-3">
            <span className="text-xs text-slate-500">Showing {transactions.length} transactions</span>
            {isError ? (
              <Button type="button" variant="outline" onClick={() => refetch()}>Retry</Button>
            ) : hasMore ? (
              <Button type="button" variant="outline" disabled={isFetching} onClick={() => setOffset((value) => value + pageSize)}>
                {isFetching ? "Loading..." : "Load More"}
              </Button>
            ) : null}
          </div>
        ) : undefined
      }
    >
      <div className="divide-y divide-slate-100 -mx-6 -my-2 max-h-[60vh] overflow-y-auto">
        {transactions.length === 0 ? (
          <div className="py-12 px-6 text-center text-slate-400 text-xs">
            {isFetching ? "Loading transactions..." : isError ? "Unable to load transactions." : "No transactions recorded yet."}
          </div>
        ) : (
          transactions.map((tx) => (
            <WalletTransactionItem
              key={tx.id}
              transaction={tx}
              currencySymbol={currencySymbol}
            />
          ))
        )}
      </div>
    </ModalWrapper>
  );
};

export default AllTransactionsModal;
