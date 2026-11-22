import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Screen, ScreenHeader } from '@components/ui/Screen';
import { SearchBar } from '@components/ui/SearchBar';
import { Chip } from '@components/ui/Chip';
import { Card } from '@components/ui/Card';
import { Badge } from '@components/ui/Badge';
import { AppButton } from '@components/ui/AppButton';
import { AppInput } from '@components/ui/AppInput';
import { AppModal } from '@components/ui/AppModal';
import { EmptyState } from '@components/ui/EmptyState';
import { Skeleton } from '@components/ui/Skeleton';
import { useToast } from '@components/ui/Toast';
import {
  createDisease,
  createDiseaseCategory,
  deleteDisease,
  listDiseaseCategories,
  listDiseases,
  updateDisease,
} from '@services/diseaseService';
import { SPECIALIZATIONS } from '@constants/index';
import { colors, spacing, typography } from '@constants/theme';
import type { Disease } from '@app-types/domain';

const SEVERITIES = ['Mild', 'Moderate', 'Severe'];
const REVIEW_STATUSES = ['pending_review', 'reviewed', 'archived'];

const emptyForm = {
  name: '',
  categoryId: '',
  overview: '',
  symptoms: '',
  causes: '',
  prevention: '',
  treatments: '',
  riskFactors: '',
  bodySystem: '',
  severity: 'Moderate',
  recommendedSpecialization: '',
  source: '',
  reviewStatus: 'pending_review',
};

export default function AdminDiseasesScreen() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Disease | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });

  const categoriesQuery = useQuery({ queryKey: ['disease-categories'], queryFn: listDiseaseCategories });
  const query = useQuery({ queryKey: ['admin-diseases'], queryFn: () => listDiseases({}) });

  const categories = categoriesQuery.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    let data = query.data ?? [];
    if (categoryFilter !== 'all') {
      data = data.filter((disease) => disease.category_id === categoryFilter || disease.category === categoryFilter);
    }
    if (!term) return data;
    return data.filter(
      (disease) =>
        disease.name.toLowerCase().includes(term) ||
        (disease.category ?? '').toLowerCase().includes(term) ||
        (disease.recommended_specialization ?? '').toLowerCase().includes(term)
    );
  }, [query.data, search, categoryFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? '' });
    setModalOpen(true);
  };

  const openEdit = (disease: Disease) => {
    setEditing(disease);
    setForm({
      name: disease.name,
      categoryId: disease.category_id ?? '',
      overview: disease.overview ?? disease.description ?? '',
      symptoms: (disease.symptoms ?? []).join(', '),
      causes: disease.causes ?? '',
      prevention: disease.prevention ?? '',
      treatments: disease.treatments ?? '',
      riskFactors: disease.risk_factors ?? '',
      bodySystem: disease.body_system ?? '',
      severity: disease.severity ?? 'Moderate',
      recommendedSpecialization: disease.recommended_specialization ?? '',
      source: disease.source ?? '',
      reviewStatus: disease.review_status ?? 'pending_review',
    });
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!form.name.trim()) throw new Error('Condition name is required.');
      if (!form.categoryId) throw new Error('Choose a category first.');
      const payload = {
        name: form.name.trim(),
        category_id: form.categoryId,
        category: categories.find((category) => category.id === form.categoryId)?.name ?? null,
        overview: form.overview.trim() || null,
        description: form.overview.trim() || null,
        symptoms: form.symptoms.split(',').map((item) => item.trim()).filter(Boolean),
        causes: form.causes.trim() || null,
        prevention: form.prevention.trim() || null,
        treatments: form.treatments.trim() || null,
        risk_factors: form.riskFactors.trim() || null,
        body_system: form.bodySystem.trim() || null,
        severity: form.severity,
        recommended_specialization: form.recommendedSpecialization.trim() || null,
        source: form.source.trim() || null,
        review_status: form.reviewStatus,
      };
      if (editing) {
        await updateDisease(editing.id, payload);
      } else {
        await createDisease(payload);
      }
    },
    onSuccess: () => {
      showToast({ type: 'success', title: editing ? 'Condition updated' : 'Condition added', message: 'Patient education content is up to date.' });
      setModalOpen(false);
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not save condition', message: error?.message ?? 'Try again.' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDisease(id),
    onSuccess: () => {
      showToast({ type: 'success', title: 'Condition deleted', message: 'The condition was removed.' });
      query.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not delete condition', message: error?.message ?? 'Try again.' }),
  });

  const categoryMutation = useMutation({
    mutationFn: async () => {
      if (!newCategory.name.trim()) throw new Error('Category name is required.');
      await createDiseaseCategory({ name: newCategory.name, description: newCategory.description });
    },
    onSuccess: () => {
      showToast({ type: 'success', title: 'Category added', message: 'You can now file conditions under it.' });
      setNewCategory({ name: '', description: '' });
      categoriesQuery.refetch();
    },
    onError: (error: any) => showToast({ type: 'error', title: 'Could not add category', message: error?.message ?? 'Try again.' }),
  });

  const confirmDelete = (disease: Disease) => {
    Alert.alert('Delete condition?', `${disease.name} will be removed from the patient library.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(disease.id) },
    ]);
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => query.refetch()}>
      <ScreenHeader
        title="Diseases"
        subtitle="Curate reviewed, non-diagnostic patient education content."
        right={<AppButton title="Add condition" size="sm" icon="add" onPress={openCreate} />}
      />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search conditions or specialties" />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Chip label="All categories" selected={categoryFilter === 'all'} onPress={() => setCategoryFilter('all')} />
        {categories.map((category) => (
          <Chip key={category.id} label={category.name} selected={categoryFilter === category.id} onPress={() => setCategoryFilter(category.id)} />
        ))}
        <Chip label="+ Category" selected={false} onPress={() => setCategoryOpen(true)} />
      </View>

      <Text style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12 }}>
        {query.isLoading ? 'Loading conditions…' : `${filtered.length} condition${filtered.length === 1 ? '' : 's'}`}
      </Text>

      {query.isLoading ? (
        <View style={{ gap: 8 }}>
          <Skeleton height={100} />
          <Skeleton height={100} />
        </View>
      ) : filtered.length > 0 ? (
        <View style={{ gap: 8 }}>
          {filtered.map((disease) => (
            <Card key={disease.id}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ color: colors.textPrimary, fontFamily: typography.headingSemiBold, fontSize: 15 }}>
                    {disease.name}
                  </Text>
                  <Text numberOfLines={1} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, marginTop: 1 }}>
                    {disease.category ?? 'Uncategorized'}
                    {disease.recommended_specialization ? ` · ${disease.recommended_specialization}` : ''}
                  </Text>
                </View>
                <Badge label={disease.review_status ?? 'pending_review'} tone={disease.review_status === 'reviewed' ? 'success' : disease.review_status === 'archived' ? 'neutral' : 'warning'} size="sm" />
              </View>
              <Text numberOfLines={2} style={{ color: colors.textSecondary, fontFamily: typography.bodyRegular, fontSize: 12, lineHeight: 18, marginTop: spacing.sm }}>
                {disease.overview ?? disease.description ?? 'No overview added yet.'}
              </Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, flexWrap: 'wrap' }}>
                {disease.severity ? <Badge label={disease.severity} tone={disease.severity === 'Severe' ? 'danger' : disease.severity === 'Mild' ? 'success' : 'warning'} size="sm" /> : null}
                {(disease.symptoms ?? []).slice(0, 3).map((symptom) => (
                  <Badge key={symptom} label={symptom} tone="neutral" size="sm" />
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }}>
                <AppButton title="Edit" variant="outline" size="sm" icon="create-outline" onPress={() => openEdit(disease)} />
                <AppButton title="Delete" variant="ghost" size="sm" onPress={() => confirmDelete(disease)} loading={deleteMutation.isPending} />
              </View>
            </Card>
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState icon="pulse-outline" title="No conditions found" subtitle="Add a condition or choose another category." />
        </Card>
      )}

      <AppModal
        visible={modalOpen}
        title={editing ? 'Edit condition' : 'Add condition'}
        subtitle="Use plain language and cite a reputable source."
        onClose={() => setModalOpen(false)}
        footer={<AppButton title={editing ? 'Save changes' : 'Add condition'} onPress={() => saveMutation.mutate()} loading={saveMutation.isPending} fullWidth />}
      >
        <AppInput label="Condition name" value={form.name} onChangeText={(value) => setForm((prev) => ({ ...prev, name: value }))} required />
        <Text style={fieldLabel}>Category</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {categories.map((category) => (
            <Chip key={category.id} label={category.name} selected={form.categoryId === category.id} onPress={() => setForm((prev) => ({ ...prev, categoryId: category.id }))} />
          ))}
        </View>
        <AppInput label="Overview" value={form.overview} onChangeText={(value) => setForm((prev) => ({ ...prev, overview: value }))} multiline numberOfLines={3} />
        <AppInput label="Symptoms" value={form.symptoms} onChangeText={(value) => setForm((prev) => ({ ...prev, symptoms: value }))} placeholder="Fever, fatigue — comma separated" />
        <AppInput label="Causes" value={form.causes} onChangeText={(value) => setForm((prev) => ({ ...prev, causes: value }))} multiline numberOfLines={2} />
        <AppInput label="Prevention" value={form.prevention} onChangeText={(value) => setForm((prev) => ({ ...prev, prevention: value }))} multiline numberOfLines={2} />
        <AppInput label="Treatment overview" value={form.treatments} onChangeText={(value) => setForm((prev) => ({ ...prev, treatments: value }))} multiline numberOfLines={2} />
        <AppInput label="Risk factors" value={form.riskFactors} onChangeText={(value) => setForm((prev) => ({ ...prev, riskFactors: value }))} multiline numberOfLines={2} />
        <AppInput label="Body system" value={form.bodySystem} onChangeText={(value) => setForm((prev) => ({ ...prev, bodySystem: value }))} placeholder="Respiratory, Cardiovascular…" />
        <Text style={fieldLabel}>Severity</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {SEVERITIES.map((severity) => (
            <Chip key={severity} label={severity} selected={form.severity === severity} onPress={() => setForm((prev) => ({ ...prev, severity }))} />
          ))}
        </View>
        <Text style={fieldLabel}>Recommended specialty</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }}>
          {SPECIALIZATIONS.map((item) => (
            <Chip key={item} label={item} selected={form.recommendedSpecialization === item} onPress={() => setForm((prev) => ({ ...prev, recommendedSpecialization: item }))} />
          ))}
        </View>
        <AppInput label="Source" value={form.source} onChangeText={(value) => setForm((prev) => ({ ...prev, source: value }))} placeholder="WHO, NHS, CDC…" />
        <Text style={fieldLabel}>Review status</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {REVIEW_STATUSES.map((status) => (
            <Chip key={status} label={status.replace('_', ' ')} selected={form.reviewStatus === status} onPress={() => setForm((prev) => ({ ...prev, reviewStatus: status }))} />
          ))}
        </View>
      </AppModal>

      <AppModal
        visible={categoryOpen}
        title="Disease categories"
        subtitle="Organize conditions for easier browsing."
        onClose={() => setCategoryOpen(false)}
        footer={<AppButton title="Add category" onPress={() => categoryMutation.mutate()} loading={categoryMutation.isPending} fullWidth />}
      >
        <AppInput label="Category name" value={newCategory.name} onChangeText={(value) => setNewCategory((prev) => ({ ...prev, name: value }))} placeholder="e.g. Respiratory" />
        <AppInput label="Description" value={newCategory.description} onChangeText={(value) => setNewCategory((prev) => ({ ...prev, description: value }))} multiline numberOfLines={2} />
        <Text style={fieldLabel}>Existing categories</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {categories.map((category) => (
            <Badge key={category.id} label={category.name} tone="neutral" />
          ))}
        </View>
      </AppModal>
    </Screen>
  );
}

const fieldLabel = {
  color: colors.textPrimary,
  fontFamily: typography.bodyMedium,
  fontSize: 13,
  marginBottom: spacing.sm,
} as const;
