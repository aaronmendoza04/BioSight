'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import {
  Search, Activity, Database, Camera, MapPin, Fish, ShieldCheck, Clock, Leaf, ArrowUpRight,
} from 'lucide-react';
import {
  AdminPageHeader, AdminCard, LoadingState, EmptyState, SearchField, Badge, StatCard,
} from '../../../components/admin/AdminUI';
import ExportMenu, { ExportStatus } from '../../../components/admin/ExportMenu';
import useAdminExport from '../../../hooks/useAdminExport';
import { isCommunityPost } from '../../../utils/community';

export default function AdminScannedDatabase() {
  const [filter, setFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sightings, setSightings] = useState([]);
  const [loading, setLoading] = useState(true);
  const { status: exportStatus, run: runExport } = useAdminExport();

  const [supabase] = useState(() =>
    createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    )
  );

  const fetchSightings = async () => {
    // Fetch all student scans from the sightings table
    const { data, error } = await supabase
      .from('sightings')
      .select('*')
      .order('created_at', { ascending: false });

    // The scan archive excludes manual community posts; those are reviewed
    // and managed from the Data Verification queue instead.
    if (!error) setSightings((data || []).filter((sighting) => !isCommunityPost(sighting)));
    setLoading(false);
  };

  useEffect(() => {
    let active = true;

    // State is set inside the promise callback so the effect itself never
    // triggers a synchronous render pass.
    supabase
      .from('sightings')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error) setSightings((data || []).filter((sighting) => !isCommunityPost(sighting)));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [supabase]);

  const filteredSightings = sightings.filter((s) => {
    const matchesSearch =
      s.common_name?.toLowerCase().includes(filter.toLowerCase()) ||
      s.user_name?.toLowerCase().includes(filter.toLowerCase());
    const matchesStatus = statusFilter === 'All' || (s.status || 'Pending') === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const verifiedCount = sightings.filter((s) => s.status === 'Verified').length;
  const pendingCount = sightings.filter((s) => (s.status || 'Pending') === 'Pending').length;

  const buildExportPayload = () => {
    const verified = filteredSightings.filter((s) => s.status === 'Verified').length;
    const pending = filteredSightings.filter((s) => (s.status || 'Pending') === 'Pending').length;
    const rejected = filteredSightings.filter((s) => s.status === 'Rejected').length;

    return {
      filename: 'BioSight_Scan_Database',
      title: 'Global Scan Database',
      subtitle: `Wildlife scans${
        statusFilter === 'All' ? '' : ` - ${statusFilter} only`
      }${filter ? ` - search "${filter}"` : ''}.`,
      summary: [
        { label: 'Records', value: filteredSightings.length },
        { label: 'Verified', value: verified },
        { label: 'Pending', value: pending },
        { label: 'Rejected', value: rejected },
      ],
      columns: [
        { key: 'species', header: 'Species' },
        { key: 'scientific', header: 'Scientific name' },
        { key: 'status', header: 'Status' },
        { key: 'conservation', header: 'Conservation' },
        { key: 'confidence', header: 'Confidence' },
        { key: 'explorer', header: 'Explorer' },
        { key: 'location', header: 'Location' },
        { key: 'scanned', header: 'Scanned' },
      ],
      rows: filteredSightings.map((sighting) => {
        const confidence = sighting.confidence;
        const confidenceValue = Number(confidence);

        return {
          species: sighting.common_name || 'Unknown Species',
          scientific: sighting.scientific_name || '-',
          status: sighting.status || 'Pending',
          conservation: sighting.conservation_status || '-',
          confidence:
            confidence === null ||
            confidence === undefined ||
            confidence === '' ||
            !Number.isFinite(confidenceValue)
              ? '-'
              : `${Math.round(confidenceValue)}%`,
          explorer: sighting.user_name || 'Explorer',
          location: sighting.location || 'Mindoro, Philippines',
          scanned: sighting.created_at
            ? new Date(sighting.created_at).toLocaleString('en-PH', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })
            : '-',
        };
      }),
    };
  };

  if (loading) {
    return <LoadingState label="Loading global scan database..." />;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Database}
        eyebrow="Ecosystem records"
        title="Global Scan Database"
        description="Every wildlife discovery captured by BioSight explorers, in one searchable archive."
        actions={
          <>
            <ExportMenu
              onExport={(format) => runExport(format, buildExportPayload())}
              count={filteredSightings.length}
            />
            <button
              onClick={fetchSightings}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
            >
              <Activity size={16} /> Refresh
            </button>
          </>
        }
      />

      <ExportStatus status={exportStatus} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={Fish} label="Total scans" value={sightings.length} toneName="emerald" />
        <StatCard icon={ShieldCheck} label="Verified records" value={verifiedCount} toneName="blue" />
        <StatCard icon={Clock} label="Pending review" value={pendingCount} toneName="amber" />
      </div>

      <AdminCard className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchField
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search by species or explorer name..."
            className="flex-1"
          />
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-slate-50 p-1.5">
            {['All', 'Verified', 'Pending', 'Rejected'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                  statusFilter === status
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </AdminCard>

      {filteredSightings.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredSightings.map((sighting) => {
            const uniqueId = sighting.sighting_id || sighting.id;
            const status = sighting.status || 'Pending';

            return (
              <Link href={`/admin/species/edit?id=${uniqueId}`} key={uniqueId} className="group">
                <AdminCard hover className="flex h-full flex-col overflow-hidden">
                  <div className="relative h-44 overflow-hidden bg-slate-100">
                    {sighting.image_url ? (
                      <img
                        src={sighting.image_url}
                        alt={sighting.common_name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-300">
                        <Camera size={34} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent" />
                    <div className="absolute right-3 top-3">
                      <Badge toneName={status === 'Verified' ? 'emerald' : status === 'Rejected' ? 'rose' : 'amber'} dot>
                        {status}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-black leading-tight text-slate-800 transition-colors group-hover:text-emerald-700">
                          {sighting.common_name || 'Unknown Species'}
                        </h3>
                        <p className="truncate text-[11px] italic text-slate-400">
                          {sighting.scientific_name || 'Scientific name unavailable'}
                        </p>
                      </div>
                      <ArrowUpRight
                        size={16}
                        className="mt-0.5 shrink-0 text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-500"
                      />
                    </div>

                    <div className="mt-4 flex flex-1 flex-col justify-end gap-2 border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                        <MapPin size={12} className="text-emerald-500" />
                        <span className="truncate">{sighting.location || 'Mindoro, Philippines'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                        <Leaf size={12} className="text-lime-600" />
                        <span className="truncate">Scanned by {sighting.user_name || 'Explorer'}</span>
                      </div>
                    </div>
                  </div>
                </AdminCard>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Database}
          title="No scans found"
          description={`Nothing matches “${filter || statusFilter}”. Try a different search or status filter.`}
          action={
            <button
              onClick={() => {
                setFilter('');
                setStatusFilter('All');
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
            >
              <Search size={16} /> Clear filters
            </button>
          }
        />
      )}
    </div>
  );
}
