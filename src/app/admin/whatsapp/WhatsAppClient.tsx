'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import Image from 'next/image'
import {
  MessageCircle,
  Send,
  FileText,
  Users,
  QrCode,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  Save,
  Copy,
  Check,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  Link2,
  PowerOff,
  Smartphone,
  ShieldCheck,
} from 'lucide-react'
import {
  fetchWhatsAppConfig,
  patchWhatsAppConfig,
  fetchWhatsAppConnection,
  postWhatsAppConnectionAction,
  fetchWhatsAppGroups,
  postWhatsAppGroup,
  patchWhatsAppGroup,
  deleteWhatsAppGroup,
  fetchWhatsAppTemplates,
  postWhatsAppTemplate,
  patchWhatsAppTemplate,
  deleteWhatsAppTemplate,
  fetchWhatsAppMessages,
  postWhatsAppSend,
  fetchClientes,
  type ClienteAPI,
} from '@/lib/store/api-client'
import {
  LrrButton,
  LrrCard,
  LrrBadge,
  LrrSectionHeader,
  LrrTabs,
  LrrSelect,
  LrrSearchInput,
  LrrTextInput,
  LrrTextArea,
  LrrSwitch,
  LrrModal,
  LrrConfirmModal,
  LrrEmptyState,
  WhatsAppIcon,
  useToast,
} from '@/components/ui'
import { BRAND_NAME, SITE_URL } from '@/lib/config/brand'
import { fmtDateCO } from '@/lib/utils/format'
import {
  TEMPLATE_VARIABLES,
  WHATSAPP_EVENT_OPTIONS,
  renderWhatsAppTemplate,
} from '@/lib/whatsapp/templates'
import type {
  RemoteWhatsAppGroup,
  WhatsAppConfigPublic,
  WhatsAppConnectionStatus,
  WhatsAppGroupRow,
  WhatsAppMessageRow,
  WhatsAppProviderMode,
  WhatsAppTemplateRow,
} from '@/lib/whatsapp/types'
import styles from './whatsapp.module.css'

type WaTab = 'mensajeria' | 'plantillas' | 'grupos' | 'conexion'
type SendMode = 'client' | 'group' | 'free' | 'segment'

const STATUS_BADGE_MAP: Record<
  WhatsAppConnectionStatus,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }
> = {
  connected: { label: 'Conectado', variant: 'success' },
  connecting: { label: 'Esperando QR', variant: 'warning' },
  disconnected: { label: 'Desconectado', variant: 'danger' },
  unconfigured: { label: 'Sin configurar', variant: 'neutral' },
  assisted: { label: 'Modo Asistido', variant: 'info' },
}

export default function WhatsAppClient() {
  const { toast } = useToast()

  const [tab, setTab] = useState<WaTab>('mensajeria')
  const [loading, setLoading] = useState(true)
  const [tableMissing, setTableMissing] = useState(false)

  // Config & Connection
  const [config, setConfig] = useState<WhatsAppConfigPublic | null>(null)
  const [connStatus, setConnStatus] = useState<WhatsAppConnectionStatus>('unconfigured')
  const [connDetail, setConnDetail] = useState('')
  const [checkingConn, setCheckingConn] = useState(false)

  // Data
  const [clientes, setClientes] = useState<ClienteAPI[]>([])
  const [groups, setGroups] = useState<WhatsAppGroupRow[]>([])
  const [templates, setTemplates] = useState<WhatsAppTemplateRow[]>([])
  const [messages, setMessages] = useState<WhatsAppMessageRow[]>([])

  // Composer state
  const [sendMode, setSendMode] = useState<SendMode>('client')
  const [selectedClientPhone, setSelectedClientPhone] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [freePhone, setFreePhone] = useState('')
  const [freeName, setFreeName] = useState('')
  const [segmentTier, setSegmentTier] = useState<'VIP' | 'Recurrente' | 'Nuevo'>('VIP')
  const [selectedTplSlug, setSelectedTplSlug] = useState('')
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)

  // History filter
  const [msgFilter, setMsgFilter] = useState<'all' | 'client' | 'group'>('all')
  const [msgSearch, setMsgSearch] = useState('')

  // Template Modal
  const [tplModalOpen, setTplModalOpen] = useState(false)
  const [editingTpl, setEditingTpl] = useState<WhatsAppTemplateRow | null>(null)
  const [tplForm, setTplForm] = useState({
    name: '',
    slug: '',
    event_key: 'manual_campaign',
    target_type: 'client' as 'client' | 'group',
    target_group_slug: '',
    body: '',
    auto_send: false,
    active: true,
  })
  const [savingTpl, setSavingTpl] = useState(false)
  const [tplToDelete, setTplToDelete] = useState<WhatsAppTemplateRow | null>(null)

  // Group Modal & Sync
  const [groupModalOpen, setGroupModalOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState<WhatsAppGroupRow | null>(null)
  const [groupForm, setGroupForm] = useState({
    name: '',
    slug: '',
    jid: '',
    purpose: 'operacion',
    description: '',
    active: true,
  })
  const [savingGroup, setSavingGroup] = useState(false)
  const [groupToDelete, setGroupToDelete] = useState<WhatsAppGroupRow | null>(null)
  const [syncingGroups, setSyncingGroups] = useState(false)
  const [remoteGroups, setRemoteGroups] = useState<RemoteWhatsAppGroup[]>([])
  const [syncModalOpen, setSyncModalOpen] = useState(false)

  // Connection form & QR
  const [connForm, setConnForm] = useState({
    provider: 'evolution' as WhatsAppProviderMode,
    evolution_url: '',
    evolution_api_key: '',
    evolution_instance: 'limpiezarr',
    meta_phone_number_id: '',
    meta_access_token: '',
    meta_waba_id: '',
    meta_verify_token: '',
    webhook_secret: '',
    auto_notify_enabled: false,
  })
  const [savingConn, setSavingConn] = useState(false)
  const [qrBase64, setQrBase64] = useState('')
  const [pairingCode, setPairingCode] = useState('')
  const [pairingPhone, setPairingPhone] = useState('')
  const [qrErrorMsg, setQrErrorMsg] = useState('')
  const [qrLoading, setQrLoading] = useState(false)
  const [copiedWebhook, setCopiedWebhook] = useState(false)

  const refreshMessages = useCallback(async () => {
    try {
      const params: Record<string, string> = {}
      if (msgFilter !== 'all') params.type = msgFilter
      if (msgSearch.trim()) params.q = msgSearch.trim()
      const res = await fetchWhatsAppMessages(params)
      if (res.ok) setMessages(res.data)
    } catch {
      /* ignore */
    }
  }, [msgFilter, msgSearch])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [cfgRes, connRes, grpRes, tplRes, msgRes, cliRes] = await Promise.all([
        fetchWhatsAppConfig(),
        fetchWhatsAppConnection(),
        fetchWhatsAppGroups(),
        fetchWhatsAppTemplates(),
        fetchWhatsAppMessages(),
        fetchClientes().catch(() => ({ ok: false, data: [] as ClienteAPI[] })),
      ])

      if (cfgRes.ok) {
        setConfig(cfgRes.data)
        setConnForm((prev) => ({
          ...prev,
          provider: cfgRes.data.provider,
          evolution_url: cfgRes.data.evolution_url,
          evolution_instance: cfgRes.data.evolution_instance || 'limpiezarr',
          meta_phone_number_id: cfgRes.data.meta_phone_number_id,
          meta_waba_id: cfgRes.data.meta_waba_id,
          meta_verify_token: cfgRes.data.meta_verify_token,
          auto_notify_enabled: cfgRes.data.auto_notify_enabled,
        }))
        if (cfgRes.tableMissing) setTableMissing(true)
      }

      if (connRes.ok) {
        setConnStatus(connRes.status)
        setConnDetail(connRes.detail)
      }

      if (grpRes.ok) {
        setGroups(grpRes.data)
        if (grpRes.tableMissing) setTableMissing(true)
      }

      if (tplRes.ok) {
        setTemplates(tplRes.data)
        if (tplRes.tableMissing) setTableMissing(true)
      }

      if (msgRes.ok) {
        setMessages(msgRes.data)
      }

      if (cliRes.ok) {
        setClientes(cliRes.data)
      }
    } catch {
      toast('Error cargando el Centro WhatsApp', 'error')
    }
    setLoading(false)
  }, [toast])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchWhatsAppConfig(),
      fetchWhatsAppConnection(),
      fetchWhatsAppGroups(),
      fetchWhatsAppTemplates(),
      fetchWhatsAppMessages(),
      fetchClientes().catch(() => ({ ok: false, data: [] as ClienteAPI[] })),
    ])
      .then(([cfgRes, connRes, grpRes, tplRes, msgRes, cliRes]) => {
        if (cancelled) return
        if (cfgRes.ok) {
          setConfig(cfgRes.data)
          setConnForm((prev) => ({
            ...prev,
            provider: cfgRes.data.provider,
            evolution_url: cfgRes.data.evolution_url,
            evolution_instance: cfgRes.data.evolution_instance || 'limpiezarr',
            meta_phone_number_id: cfgRes.data.meta_phone_number_id,
            meta_waba_id: cfgRes.data.meta_waba_id,
            meta_verify_token: cfgRes.data.meta_verify_token,
            auto_notify_enabled: cfgRes.data.auto_notify_enabled,
          }))
          if (cfgRes.tableMissing) setTableMissing(true)
        }
        if (connRes.ok) {
          setConnStatus(connRes.status)
          setConnDetail(connRes.detail)
        }
        if (grpRes.ok) {
          setGroups(grpRes.data)
          if (grpRes.tableMissing) setTableMissing(true)
        }
        if (tplRes.ok) {
          setTemplates(tplRes.data)
          if (tplRes.tableMissing) setTableMissing(true)
        }
        if (msgRes.ok) setMessages(msgRes.data)
        if (cliRes.ok) setClientes(cliRes.data)
      })
      .catch(() => {
        if (!cancelled) toast('Error cargando el Centro WhatsApp', 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [toast])

  const handleCheckConnection = async () => {
    setCheckingConn(true)
    try {
      const res = await fetchWhatsAppConnection()
      if (res.ok) {
        setConnStatus(res.status)
        setConnDetail(res.detail)
        if (res.status === 'connected') {
          setQrBase64('')
          setPairingCode('')
        }
        toast(`Estado: ${STATUS_BADGE_MAP[res.status].label}`, 'info')
      }
    } catch {
      toast('No se pudo verificar la conexión', 'error')
    }
    setCheckingConn(false)
  }

  // ── Composer Helpers ──────────────────────────────────────
  const selectedClient = useMemo(
    () => clientes.find((c) => c.telefono === selectedClientPhone) || null,
    [clientes, selectedClientPhone]
  )

  const selectedGroup = useMemo(
    () => groups.find((g) => String(g.id) === selectedGroupId) || null,
    [groups, selectedGroupId]
  )

  const segmentRecipients = useMemo(
    () => clientes.filter((c) => c.tipo === segmentTier).slice(0, 30),
    [clientes, segmentTier]
  )

  const handleApplyTemplateInComposer = (slug: string) => {
    setSelectedTplSlug(slug)
    const tpl = templates.find((t) => t.slug === slug)
    if (!tpl) return
    const rendered = renderWhatsAppTemplate(tpl.body, {
      nombre:
        sendMode === 'client' && selectedClient
          ? selectedClient.nombre
          : sendMode === 'free' && freeName
          ? freeName
          : '{nombre}',
      tienda: BRAND_NAME,
      link_tienda: SITE_URL,
      link_resena: `${SITE_URL}/#resenas`,
    })
    setMessageText(rendered)
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!messageText.trim()) {
      toast('Escribe un mensaje antes de enviar', 'warning')
      return
    }

    setSending(true)
    try {
      if (sendMode === 'segment') {
        if (segmentRecipients.length === 0) {
          toast(`No hay clientes en el segmento ${segmentTier}`, 'warning')
          setSending(false)
          return
        }
        const res = await postWhatsAppSend({
          recipients: segmentRecipients.map((c) => ({
            targetType: 'client',
            recipient: c.telefono,
            recipientName: c.nombre || c.telefono,
          })),
          text: messageText,
          templateSlug: selectedTplSlug,
        })
        toast(
          `Difusión completada: ${res.sent || 0} enviados${res.failed ? `, ${res.failed} fallidos` : ''}`,
          res.ok ? 'success' : 'error'
        )
        await refreshMessages()
        setSending(false)
        return
      }

      let targetType: 'client' | 'group' = 'client'
      let recipient = ''
      let recipientName = ''

      if (sendMode === 'client') {
        if (!selectedClient) {
          toast('Selecciona un cliente registrado', 'warning')
          setSending(false)
          return
        }
        recipient = selectedClient.telefono
        recipientName = selectedClient.nombre || selectedClient.telefono
      } else if (sendMode === 'group') {
        if (!selectedGroup) {
          toast('Selecciona un grupo de WhatsApp', 'warning')
          setSending(false)
          return
        }
        if (!selectedGroup.jid.trim()) {
          toast(`El grupo "${selectedGroup.name}" no tiene JID vinculado. Vincúlalo en la pestaña Grupos.`, 'warning')
          setSending(false)
          return
        }
        targetType = 'group'
        recipient = selectedGroup.jid.trim()
        recipientName = selectedGroup.name
      } else {
        const clean = freePhone.replace(/\D/g, '')
        if (clean.length < 7) {
          toast('Ingresa un número de teléfono válido', 'warning')
          setSending(false)
          return
        }
        recipient = clean
        recipientName = freeName.trim() || clean
      }

      const finalMsg = renderWhatsAppTemplate(messageText, {
        nombre: recipientName || 'Cliente',
        tienda: BRAND_NAME,
        link_tienda: SITE_URL,
        link_resena: `${SITE_URL}/#resenas`,
      })

      const res = await postWhatsAppSend({
        targetType,
        recipient,
        recipientName,
        text: finalMsg,
        templateSlug: selectedTplSlug,
      })

      if (res.ok) {
        if (res.mode === 'assisted' && res.waUrl) {
          window.open(res.waUrl, '_blank', 'noopener,noreferrer')
          toast('Abriendo WhatsApp Web/App (registrado en historial)', 'info')
        } else {
          toast(`Mensaje enviado a ${recipientName}`, 'success')
        }
        setMessageText('')
        await refreshMessages()
      } else {
        toast(res.error || 'No se pudo enviar el mensaje', 'error')
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error enviando mensaje', 'error')
    }
    setSending(false)
  }

  // ── Templates Handlers ────────────────────────────────────
  const handleToggleGlobalAuto = async (next: boolean) => {
    try {
      const res = await patchWhatsAppConfig({ auto_notify_enabled: next })
      if (res.ok) {
        setConfig(res.data)
        setConnForm((prev) => ({ ...prev, auto_notify_enabled: next }))
        toast(
          next
            ? 'Notificaciones automáticas activadas'
            : 'Notificaciones automáticas pausadas',
          'success'
        )
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error actualizando configuración', 'error')
    }
  }

  const openNewTemplate = () => {
    setEditingTpl(null)
    setTplForm({
      name: '',
      slug: '',
      event_key: 'manual_campaign',
      target_type: 'client',
      target_group_slug: '',
      body: '',
      auto_send: false,
      active: true,
    })
    setTplModalOpen(true)
  }

  const openEditTemplate = (t: WhatsAppTemplateRow) => {
    setEditingTpl(t)
    setTplForm({
      name: t.name,
      slug: t.slug,
      event_key: t.event_key,
      target_type: t.target_type,
      target_group_slug: t.target_group_slug || '',
      body: t.body,
      auto_send: Boolean(t.auto_send),
      active: Boolean(t.active),
    })
    setTplModalOpen(true)
  }

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tplForm.name.trim() || !tplForm.body.trim()) {
      toast('Completa el nombre y el mensaje de la plantilla', 'warning')
      return
    }
    setSavingTpl(true)
    try {
      const slugVal =
        tplForm.slug.trim() ||
        tplForm.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '')

      const res = editingTpl
        ? await patchWhatsAppTemplate({
            id: editingTpl.id,
            name: tplForm.name.trim(),
            event_key: tplForm.event_key,
            target_type: tplForm.target_type,
            target_group_slug: tplForm.target_group_slug,
            body: tplForm.body,
            auto_send: tplForm.auto_send,
            active: tplForm.active,
          })
        : await postWhatsAppTemplate({
            ...tplForm,
            slug: slugVal,
            name: tplForm.name.trim(),
          })

      if (res.ok) {
        toast(editingTpl ? 'Plantilla actualizada' : 'Plantilla creada', 'success')
        setTplModalOpen(false)
        await loadAll()
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error guardando plantilla', 'error')
    }
    setSavingTpl(false)
  }

  const handleToggleTplAuto = async (t: WhatsAppTemplateRow, next: boolean) => {
    try {
      const res = await patchWhatsAppTemplate({ id: t.id, auto_send: next })
      if (res.ok) {
        setTemplates((prev) =>
          prev.map((item) => (item.id === t.id ? { ...item, auto_send: next } : item))
        )
        toast(
          next ? `Envío automático activado en "${t.name}"` : `Envío automático desactivado`,
          'success'
        )
      }
    } catch {
      toast('No se pudo actualizar la plantilla', 'error')
    }
  }

  const handleDeleteTemplate = async () => {
    if (!tplToDelete) return
    try {
      const res = await deleteWhatsAppTemplate(tplToDelete.id)
      if (res.ok) {
        toast('Plantilla eliminada', 'success')
        setTplToDelete(null)
        await loadAll()
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error eliminando plantilla', 'error')
    }
  }

  // ── Groups Handlers ───────────────────────────────────────
  const openNewGroup = () => {
    setEditingGroup(null)
    setGroupForm({
      name: '',
      slug: '',
      jid: '',
      purpose: 'operacion',
      description: '',
      active: true,
    })
    setGroupModalOpen(true)
  }

  const openEditGroup = (g: WhatsAppGroupRow) => {
    setEditingGroup(g)
    setGroupForm({
      name: g.name,
      slug: g.slug,
      jid: g.jid || '',
      purpose: g.purpose || 'operacion',
      description: g.description || '',
      active: Boolean(g.active),
    })
    setGroupModalOpen(true)
  }

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!groupForm.name.trim()) {
      toast('Ingresa el nombre del grupo', 'warning')
      return
    }
    setSavingGroup(true)
    try {
      const slugVal =
        groupForm.slug.trim() ||
        groupForm.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '')

      const res = editingGroup
        ? await patchWhatsAppGroup({
            id: editingGroup.id,
            name: groupForm.name.trim(),
            jid: groupForm.jid.trim(),
            purpose: groupForm.purpose,
            description: groupForm.description.trim(),
            active: groupForm.active,
          })
        : await postWhatsAppGroup({
            ...groupForm,
            slug: slugVal,
            name: groupForm.name.trim(),
          })

      if (res.ok) {
        toast(editingGroup ? 'Grupo actualizado' : 'Grupo creado', 'success')
        setGroupModalOpen(false)
        await loadAll()
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error guardando grupo', 'error')
    }
    setSavingGroup(false)
  }

  const handleDeleteGroup = async () => {
    if (!groupToDelete) return
    try {
      const res = await deleteWhatsAppGroup(groupToDelete.id)
      if (res.ok) {
        toast('Grupo eliminado', 'success')
        setGroupToDelete(null)
        await loadAll()
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error eliminando grupo', 'error')
    }
  }

  const handleSyncRemoteGroups = async () => {
    setSyncingGroups(true)
    try {
      const res = await postWhatsAppConnectionAction('sync_groups')
      if (res.ok && res.groups) {
        setRemoteGroups(res.groups)
        setSyncModalOpen(true)
        toast(`${res.groups.length} grupos encontrados en tu WhatsApp`, 'success')
      } else {
        toast(res.message || 'No se pudieron sincronizar los grupos', 'error')
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error sincronizando grupos', 'error')
    }
    setSyncingGroups(false)
  }

  const handleAssignRemoteGroup = async (remote: RemoteWhatsAppGroup, localGroupId?: number) => {
    try {
      if (localGroupId) {
        const res = await patchWhatsAppGroup({ id: localGroupId, jid: remote.jid })
        if (res.ok) {
          toast(`Vinculado "${remote.name}" correctamente`, 'success')
          await loadAll()
        }
      } else {
        const slugBase = remote.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '')
          .slice(0, 40)
        const jidSuffix = remote.jid.replace(/\D/g, '').slice(-4) || 'wa'
        const res = await postWhatsAppGroup({
          name: remote.name,
          slug: `${slugBase || 'grupo'}_${jidSuffix}`,
          jid: remote.jid,
          purpose: 'difusion',
          description: `Sincronizado desde WhatsApp (${remote.participantsCount} participantes)`,
          active: true,
        })
        if (res.ok) {
          toast(`Grupo "${remote.name}" agregado a la empresa`, 'success')
          await loadAll()
        }
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error vinculando grupo', 'error')
    }
  }

  // ── Connection Handlers ───────────────────────────────────
  const handleSaveConnection = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingConn(true)
    try {
      const res = await patchWhatsAppConfig(connForm)
      if (res.ok) {
        setConfig(res.data)
        toast('Configuración guardada', 'success')
        await handleCheckConnection()
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error guardando configuración', 'error')
    }
    setSavingConn(false)
  }

  const handleGenerateQr = async (resetFirst = false) => {
    setQrLoading(true)
    setQrErrorMsg('')
    try {
      const res = await postWhatsAppConnectionAction(
        resetFirst ? 'reset' : 'connect',
        pairingPhone.trim() ? { phoneNumber: pairingPhone.trim() } : undefined
      )
      if (res.ok) {
        if (res.status === 'connected') {
          setQrBase64('')
          setPairingCode('')
          setConnStatus('connected')
          toast('¡Tu WhatsApp ya está conectado!', 'success')
        } else {
          setQrBase64(res.qrBase64 || '')
          setPairingCode(res.pairingCode || '')
          setConnStatus(res.status || 'connecting')
          toast(res.message || 'Código QR generado', 'info')
        }
      } else {
        const errText = res.message || 'No se pudo generar el QR'
        setQrErrorMsg(errText)
        toast(errText, 'error')
      }
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Error conectando'
      setQrErrorMsg(errText)
      toast(errText, 'error')
    }
    setQrLoading(false)
  }

  const handleDisconnect = async () => {
    try {
      const res = await postWhatsAppConnectionAction('disconnect')
      if (res.ok) {
        setQrBase64('')
        setPairingCode('')
        setConnStatus('disconnected')
        toast('Sesión de WhatsApp cerrada', 'info')
      } else {
        toast(res.message || 'No se pudo cerrar sesión', 'error')
      }
    } catch {
      toast('Error cerrando sesión', 'error')
    }
  }

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/whatsapp/webhook`
      : `${SITE_URL}/api/whatsapp/webhook`

  const copyWebhook = () => {
    navigator.clipboard?.writeText(webhookUrl).catch(() => {})
    setCopiedWebhook(true)
    setTimeout(() => setCopiedWebhook(false), 1800)
    toast('URL de Webhook copiada', 'success')
  }

  const sampleVars = useMemo(() => {
    const obj: Record<string, string> = {}
    for (const v of TEMPLATE_VARIABLES) obj[v.key] = v.sample
    return obj
  }, [])

  const filteredMessages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase()
    return messages.filter((m) => {
      if (msgFilter !== 'all' && m.target_type !== msgFilter) return false
      if (!q) return true
      return (
        m.recipient_name.toLowerCase().includes(q) ||
        m.recipient_jid.toLowerCase().includes(q) ||
        m.message_text.toLowerCase().includes(q)
      )
    })
  }, [messages, msgFilter, msgSearch])

  const statusInfo = STATUS_BADGE_MAP[connStatus]

  return (
    <div className={styles.page}>
      <LrrSectionHeader
        title="Centro WhatsApp Empresarial"
        subtitle="Mensajería instantánea a clientes y grupos, plantillas automáticas y conexión QR / Meta Business"
        icon={<MessageCircle size={20} />}
        actions={
          <div className="actions-grid-mobile">
            <LrrBadge variant={statusInfo.variant}>{statusInfo.label}</LrrBadge>
            <LrrButton
              variant="secondary"
              size="sm"
              loading={checkingConn}
              leftIcon={<RefreshCw size={14} />}
              onClick={handleCheckConnection}
            >
              Verificar estado
            </LrrButton>
          </div>
        }
      />

      {tableMissing && (
        <div className={styles.migrationBanner}>
          <AlertTriangle size={18} />
          <div>
            <strong>Migración SQL pendiente:</strong> ejecuta el archivo{' '}
            <code>supabase/migrations/004_whatsapp_center.sql</code> en el SQL Editor de
            Supabase para guardar configuración, plantillas personalizadas, grupos e historial.
          </div>
        </div>
      )}

      <div style={{ marginBottom: '20px' }}>
        <LrrTabs<WaTab>
          activeId={tab}
          onChange={setTab}
          tabs={[
            { id: 'mensajeria', label: 'Mensajería', icon: <Send size={14} /> },
            { id: 'plantillas', label: 'Plantillas', icon: <FileText size={14} /> },
            { id: 'grupos', label: 'Grupos', icon: <Users size={14} /> },
            { id: 'conexion', label: 'Conexión QR / Meta', icon: <QrCode size={14} /> },
          ]}
        />
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
        </div>
      ) : tab === 'mensajeria' ? (
        <div className={styles.messagingGrid}>
          {/* Compositor */}
          <LrrCard padding="20px">
            <h3 className={styles.panelTitle}>
              <WhatsAppIcon size={18} /> Enviar Mensaje Instantáneo
            </h3>

            <form onSubmit={handleSendMessage} className={styles.composerForm}>
              <div className={styles.modeGrid}>
                {[
                  { id: 'client' as const, label: 'Cliente' },
                  { id: 'group' as const, label: 'Grupo' },
                  { id: 'free' as const, label: 'Número' },
                  { id: 'segment' as const, label: 'Difusión' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`${styles.modePill} ${sendMode === m.id ? styles.modePillActive : ''}`}
                    onClick={() => setSendMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {sendMode === 'client' && (
                <LrrSelect
                  label="Cliente registrado"
                  searchable
                  placeholder="Buscar cliente por nombre o teléfono..."
                  value={selectedClientPhone}
                  onChange={setSelectedClientPhone}
                  options={clientes.map((c) => ({
                    value: c.telefono,
                    label: c.nombre || c.telefono,
                    subtitle: `${c.telefono} · ${c.barrio || c.ciudad}`,
                    badge: c.tipo,
                  }))}
                />
              )}

              {sendMode === 'group' && (
                <>
                  <LrrSelect
                    label="Grupo de WhatsApp"
                    searchable={false}
                    placeholder="Selecciona un grupo..."
                    value={selectedGroupId}
                    onChange={setSelectedGroupId}
                    options={groups.map((g) => ({
                      value: String(g.id),
                      label: g.name,
                      subtitle: g.jid ? `JID: ${g.jid}` : 'Sin vincular aún',
                      badge: g.jid ? 'Listo' : 'Pendiente',
                    }))}
                  />
                  {selectedGroup && !selectedGroup.jid && (
                    <div className={styles.inlineWarn}>
                      <span>Este grupo aún no tiene JID vinculado.</span>
                      <button type="button" onClick={() => setTab('grupos')}>
                        Vincular grupo →
                      </button>
                    </div>
                  )}
                </>
              )}

              {sendMode === 'free' && (
                <div className={styles.twoFields}>
                  <LrrTextInput
                    label="Número WhatsApp *"
                    type="tel"
                    placeholder="3001234567"
                    value={freePhone}
                    onChange={setFreePhone}
                    required
                  />
                  <LrrTextInput
                    label="Nombre (opcional)"
                    placeholder="Nombre del contacto"
                    value={freeName}
                    onChange={setFreeName}
                  />
                </div>
              )}

              {sendMode === 'segment' && (
                <div className={styles.segmentBox}>
                  <LrrSelect
                    label="Segmento de clientes"
                    searchable={false}
                    value={segmentTier}
                    onChange={(v) => setSegmentTier(v as 'VIP' | 'Recurrente' | 'Nuevo')}
                    options={[
                      { value: 'VIP', label: 'Clientes VIP' },
                      { value: 'Recurrente', label: 'Clientes Recurrentes' },
                      { value: 'Nuevo', label: 'Clientes Nuevos' },
                    ]}
                  />
                  <p className={styles.segmentHint}>
                    Se enviará de forma segura a <strong>{segmentRecipients.length}</strong>{' '}
                    clientes del segmento (máx. 30 por lote). Usa <code>{'{nombre}'}</code> para
                    personalizar.
                  </p>
                </div>
              )}

              <LrrSelect
                label="Cargar plantilla rápida (opcional)"
                searchable={false}
                placeholder="-- Elegir plantilla --"
                value={selectedTplSlug}
                onChange={handleApplyTemplateInComposer}
                options={templates.map((t) => ({
                  value: t.slug,
                  label: t.name,
                  badge: t.target_type === 'group' ? 'Grupo' : 'Cliente',
                }))}
              />

              <LrrTextArea
                label="Mensaje *"
                rows={5}
                value={messageText}
                onChange={setMessageText}
                placeholder="Escribe tu mensaje instantáneo..."
                required
              />

              {messageText.trim() && (
                <div className={styles.waBubblePreview}>
                  <span className={styles.waBubbleLabel}>Vista previa WhatsApp</span>
                  <p>{messageText}</p>
                </div>
              )}

              <LrrButton
                type="submit"
                size="lg"
                fullWidth
                loading={sending}
                leftIcon={<Send size={16} />}
              >
                {sendMode === 'segment'
                  ? `Enviar difusión (${segmentRecipients.length})`
                  : 'Enviar ahora'}
              </LrrButton>
            </form>
          </LrrCard>

          {/* Bandeja / Historial */}
          <LrrCard padding="20px">
            <div className={styles.inboxHeader}>
              <div>
                <h3 className={styles.panelTitle} style={{ margin: 0 }}>
                  Historial de Mensajes
                </h3>
                <p className={styles.subText}>
                  Últimos envíos y mensajes entrantes vía Webhook
                </p>
              </div>
              <LrrButton
                variant="secondary"
                size="sm"
                leftIcon={<RefreshCw size={14} />}
                onClick={refreshMessages}
              >
                Actualizar
              </LrrButton>
            </div>

            <div className={styles.inboxFilters}>
              <div className={styles.filterPills}>
                {[
                  { id: 'all' as const, label: 'Todos' },
                  { id: 'client' as const, label: 'Clientes' },
                  { id: 'group' as const, label: 'Grupos' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`${styles.filterChip} ${msgFilter === f.id ? styles.filterChipActive : ''}`}
                    onClick={() => setMsgFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <LrrSearchInput
                value={msgSearch}
                onChange={setMsgSearch}
                placeholder="Filtrar historial..."
                compact
              />
            </div>

            {filteredMessages.length === 0 ? (
              <LrrEmptyState
                icon={<MessageCircle size={26} />}
                title="Sin mensajes en el historial"
                description="Los mensajes que envíes desde aquí o las automatizaciones aparecerán en tiempo real."
              />
            ) : (
              <div className={styles.msgFeed}>
                {filteredMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`${styles.msgItem} ${
                      m.direction === 'inbound' ? styles.msgInbound : styles.msgOutbound
                    }`}
                  >
                    <div className={styles.msgTop}>
                      <div className={styles.msgWho}>
                        {m.direction === 'inbound' ? (
                          <ArrowDownLeft size={14} color="var(--color-info)" />
                        ) : (
                          <ArrowUpRight size={14} color="var(--color-primary)" />
                        )}
                        <strong>{m.recipient_name || m.recipient_jid}</strong>
                        <LrrBadge variant={m.target_type === 'group' ? 'info' : 'neutral'}>
                          {m.target_type === 'group' ? 'Grupo' : 'Cliente'}
                        </LrrBadge>
                        <LrrBadge
                          variant={
                            m.status === 'failed'
                              ? 'danger'
                              : m.status === 'sent' || m.status === 'received'
                              ? 'success'
                              : 'warning'
                          }
                        >
                          {m.status === 'sent'
                            ? 'Enviado'
                            : m.status === 'received'
                            ? 'Recibido'
                            : m.status === 'assisted'
                            ? 'Asistido'
                            : 'Error'}
                        </LrrBadge>
                      </div>
                      <span className={styles.msgTime}>
                        {fmtDateCO(m.created_at, { withTime: true })}
                      </span>
                    </div>

                    <p className={styles.msgBody}>{m.message_text}</p>

                    {m.error_message && (
                      <p className={styles.msgError}>Detalle: {m.error_message}</p>
                    )}

                    <div className={styles.msgFoot}>
                      <button
                        type="button"
                        className={styles.replyBtn}
                        onClick={() => {
                          if (m.target_type === 'group') {
                            const g = groups.find((gr) => gr.jid === m.recipient_jid)
                            if (g) {
                              setSendMode('group')
                              setSelectedGroupId(String(g.id))
                            }
                          } else {
                            setSendMode('free')
                            setFreePhone(m.recipient_jid)
                            setFreeName(m.recipient_name)
                          }
                        }}
                      >
                        Responder en compositor
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </LrrCard>
        </div>
      ) : tab === 'plantillas' ? (
        <div className={styles.stack}>
          <LrrCard variant="highlight" padding="18px">
            <div className={styles.autoBanner}>
              <div>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={18} color="var(--color-primary)" /> Automatizaciones en Pedidos
                </h3>
                <p className={styles.subText} style={{ marginTop: '4px' }}>
                  Cuando está activo y tu conector QR o Meta está conectado, las plantillas marcadas
                  con <strong>Envío automático</strong> se disparan solas al crear pedidos o cambiar su estado.
                </p>
              </div>
              <div className={styles.autoBannerActions}>
                <LrrSwitch
                  checked={Boolean(config?.auto_notify_enabled)}
                  onChange={handleToggleGlobalAuto}
                  label={config?.auto_notify_enabled ? 'Automatización ACTIVA' : 'Automatización PAUSADA'}
                />
                <LrrButton size="sm" leftIcon={<Plus size={15} />} onClick={openNewTemplate}>
                  Nueva Plantilla
                </LrrButton>
              </div>
            </div>
          </LrrCard>

          {(['client', 'group'] as const).map((groupType) => {
            const list = templates.filter((t) => t.target_type === groupType)
            return (
              <div key={groupType} className={styles.tplSection}>
                <h3 className={styles.tplSectionTitle}>
                  {groupType === 'client'
                    ? `Plantillas para Clientes (${list.length})`
                    : `Plantillas para Grupos (${list.length})`}
                </h3>
                <div className={styles.tplGrid}>
                  {list.map((t) => {
                    const evLabel =
                      WHATSAPP_EVENT_OPTIONS.find((o) => o.value === t.event_key)?.label ||
                      t.event_key
                    return (
                      <LrrCard key={t.id} padding="16px" className={styles.tplCard}>
                        <div className={styles.tplTop}>
                          <div>
                            <strong>{t.name}</strong>
                            <div className={styles.tplBadges}>
                              <LrrBadge variant="primary">{evLabel}</LrrBadge>
                              {t.target_group_slug && (
                                <LrrBadge variant="info">Grupo: {t.target_group_slug}</LrrBadge>
                              )}
                            </div>
                          </div>
                          <LrrSwitch
                            checked={Boolean(t.auto_send)}
                            onChange={(checked) => handleToggleTplAuto(t, checked)}
                            label="Automático"
                          />
                        </div>

                        <pre className={styles.tplPreview}>{t.body}</pre>

                        <div className={styles.tplActions}>
                          <LrrButton
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setSendMode(t.target_type === 'group' ? 'group' : 'client')
                              handleApplyTemplateInComposer(t.slug)
                              setTab('mensajeria')
                            }}
                          >
                            Usar en Mensajería
                          </LrrButton>
                          <LrrButton
                            size="sm"
                            variant="ghost"
                            leftIcon={<Pencil size={13} />}
                            onClick={() => openEditTemplate(t)}
                          >
                            Editar
                          </LrrButton>
                          <LrrButton
                            size="sm"
                            variant="danger"
                            leftIcon={<Trash2 size={13} />}
                            onClick={() => setTplToDelete(t)}
                          >
                            Eliminar
                          </LrrButton>
                        </div>
                      </LrrCard>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      ) : tab === 'grupos' ? (
        <div className={styles.stack}>
          <LrrCard padding="18px">
            <div className={styles.groupsToolbar}>
              <div>
                <h3 style={{ margin: 0 }}>Grupos de la Empresa</h3>
                <p className={styles.subText}>
                  Vincula los grupos reales de tu WhatsApp (requiere Conector QR en Render conectado)
                </p>
              </div>
              <div className="actions-grid-mobile">
                <LrrButton
                  variant="secondary"
                  size="sm"
                  loading={syncingGroups}
                  leftIcon={<Link2 size={15} />}
                  onClick={handleSyncRemoteGroups}
                >
                  Sincronizar desde WhatsApp
                </LrrButton>
                <LrrButton size="sm" leftIcon={<Plus size={15} />} onClick={openNewGroup}>
                  Nuevo Grupo
                </LrrButton>
              </div>
            </div>
          </LrrCard>

          <div className={styles.groupsGrid}>
            {groups.map((g) => (
              <LrrCard key={g.id} padding="18px" className={styles.groupCard}>
                <div className={styles.groupTop}>
                  <div>
                    <strong>{g.name}</strong>
                    <div className={styles.tplBadges}>
                      <LrrBadge variant="neutral">slug: {g.slug}</LrrBadge>
                      <LrrBadge variant={g.jid ? 'success' : 'warning'}>
                        {g.jid ? 'Vinculado ✓' : 'Sin vincular'}
                      </LrrBadge>
                    </div>
                  </div>
                  <LrrBadge variant="primary">{g.purpose}</LrrBadge>
                </div>

                {g.description && <p className={styles.groupDesc}>{g.description}</p>}

                <div className={styles.jidBox}>
                  <span>JID WhatsApp:</span>
                  <code>{g.jid || 'No asignado aún'}</code>
                </div>

                <div className={styles.tplActions}>
                  <LrrButton
                    size="sm"
                    variant="secondary"
                    leftIcon={<Send size={13} />}
                    onClick={() => {
                      setSendMode('group')
                      setSelectedGroupId(String(g.id))
                      setTab('mensajeria')
                    }}
                  >
                    Enviar mensaje
                  </LrrButton>
                  <LrrButton
                    size="sm"
                    variant="ghost"
                    leftIcon={<Pencil size={13} />}
                    onClick={() => openEditGroup(g)}
                  >
                    Editar
                  </LrrButton>
                  <LrrButton
                    size="sm"
                    variant="danger"
                    leftIcon={<Trash2 size={13} />}
                    onClick={() => setGroupToDelete(g)}
                  >
                    Eliminar
                  </LrrButton>
                </div>
              </LrrCard>
            ))}
          </div>
        </div>
      ) : (
        /* TAB CONEXIÓN */
        <div className={styles.connectionGrid}>
          <LrrCard padding="20px">
            <h3 className={styles.panelTitle}>
              <ShieldCheck size={18} color="var(--color-primary)" /> Proveedor de Mensajería
            </h3>

            <form onSubmit={handleSaveConnection} className={styles.stack}>
              <div className={styles.providerCards}>
                {[
                  {
                    id: 'evolution' as const,
                    title: 'Conector QR (Render)',
                    desc: 'Vincula tu WhatsApp por QR. Soporta grupos, clientes y envíos automáticos.',
                  },
                  {
                    id: 'meta_cloud' as const,
                    title: 'Meta Business API',
                    desc: 'API oficial de Meta con Token. Ideal para 1-a-1 escalable (no soporta grupos).',
                  },
                  {
                    id: 'assisted' as const,
                    title: 'Modo Asistido',
                    desc: 'Abre WhatsApp Web con el mensaje listo y guarda el historial sin servidor.',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`${styles.providerCard} ${
                      connForm.provider === opt.id ? styles.providerCardActive : ''
                    }`}
                    onClick={() => setConnForm({ ...connForm, provider: opt.id })}
                  >
                    <strong>{opt.title}</strong>
                    <span>{opt.desc}</span>
                  </button>
                ))}
              </div>

              {connForm.provider === 'evolution' && (
                <div className={styles.stack}>
                  <LrrTextInput
                    label="URL de Evolution API en Render *"
                    placeholder="https://limpiezarr-whatsapp.onrender.com"
                    value={connForm.evolution_url}
                    onChange={(v) => setConnForm({ ...connForm, evolution_url: v })}
                  />
                  <div className={styles.twoFields}>
                    <LrrTextInput
                      label={
                        config?.hasEvolutionKey
                          ? 'API Key global (guardada · deja vacío para conservar)'
                          : 'API Key global (AUTHENTICATION_API_KEY) *'
                      }
                      type="password"
                      placeholder={config?.hasEvolutionKey ? '••••••••••••' : 'Pega tu API Key'}
                      value={connForm.evolution_api_key}
                      onChange={(v) => setConnForm({ ...connForm, evolution_api_key: v })}
                    />
                    <LrrTextInput
                      label="Nombre de instancia *"
                      placeholder="limpiezarr"
                      value={connForm.evolution_instance}
                      onChange={(v) => setConnForm({ ...connForm, evolution_instance: v })}
                    />
                  </div>
                </div>
              )}

              {connForm.provider === 'meta_cloud' && (
                <div className={styles.stack}>
                  <div className={styles.twoFields}>
                    <LrrTextInput
                      label="Phone Number ID *"
                      placeholder="Ej: 123456789012345"
                      value={connForm.meta_phone_number_id}
                      onChange={(v) => setConnForm({ ...connForm, meta_phone_number_id: v })}
                    />
                    <LrrTextInput
                      label="WABA ID (opcional)"
                      placeholder="WhatsApp Business Account ID"
                      value={connForm.meta_waba_id}
                      onChange={(v) => setConnForm({ ...connForm, meta_waba_id: v })}
                    />
                  </div>
                  <LrrTextInput
                    label={
                      config?.hasMetaToken
                        ? 'Access Token permanente (guardado · deja vacío para conservar)'
                        : 'Access Token permanente *'
                    }
                    type="password"
                    placeholder={config?.hasMetaToken ? '••••••••••••' : 'EAAG...'}
                    value={connForm.meta_access_token}
                    onChange={(v) => setConnForm({ ...connForm, meta_access_token: v })}
                  />
                  <LrrTextInput
                    label="Verify Token para Webhook"
                    placeholder="limpiezarr_meta_verify"
                    value={connForm.meta_verify_token}
                    onChange={(v) => setConnForm({ ...connForm, meta_verify_token: v })}
                  />
                </div>
              )}

              <LrrTextInput
                label={
                  config?.hasWebhookSecret
                    ? 'Secreto Webhook opcional (guardado)'
                    : 'Secreto Webhook opcional'
                }
                type="password"
                placeholder="Opcional: protege /api/whatsapp/webhook"
                value={connForm.webhook_secret}
                onChange={(v) => setConnForm({ ...connForm, webhook_secret: v })}
              />

              <LrrSwitch
                checked={connForm.auto_notify_enabled}
                onChange={(checked) => setConnForm({ ...connForm, auto_notify_enabled: checked })}
                label="Activar envíos automáticos en pedidos"
                description="Ejecuta las plantillas marcadas como automáticas al crear o actualizar pedidos."
              />

              <LrrButton type="submit" loading={savingConn} leftIcon={<Save size={15} />}>
                Guardar Configuración
              </LrrButton>
            </form>
          </LrrCard>

          <div className={styles.stack}>
            <LrrCard padding="20px">
              <h3 className={styles.panelTitle}>
                <QrCode size={18} color="var(--color-primary)" /> Vinculación WhatsApp
              </h3>
              <p className={styles.subText} style={{ marginBottom: '12px' }}>
                {connDetail || 'Verifica el estado o genera un código QR para vincular tu celular.'}
              </p>

              {connForm.provider === 'evolution' ? (
                <div className={styles.qrSection}>
                  <LrrTextInput
                    label="Número WhatsApp para código de emparejamiento (opcional)"
                    type="tel"
                    placeholder="Ej: 573228230206 (genera también código de 8 dígitos)"
                    value={pairingPhone}
                    onChange={setPairingPhone}
                  />

                  <div className={styles.qrActions}>
                    <LrrButton
                      loading={qrLoading}
                      leftIcon={<QrCode size={15} />}
                      onClick={() => handleGenerateQr(false)}
                    >
                      Generar QR
                    </LrrButton>
                    <LrrButton
                      variant="secondary"
                      loading={qrLoading}
                      leftIcon={<RefreshCw size={15} />}
                      onClick={() => handleGenerateQr(true)}
                      title="Elimina la instancia atascada y genera un QR nuevo"
                    >
                      Reiniciar instancia
                    </LrrButton>
                    <LrrButton
                      variant="secondary"
                      loading={checkingConn}
                      leftIcon={<RefreshCw size={15} />}
                      onClick={handleCheckConnection}
                    >
                      Verificar conexión
                    </LrrButton>
                    {connStatus === 'connected' && (
                      <LrrButton
                        variant="danger"
                        leftIcon={<PowerOff size={15} />}
                        onClick={handleDisconnect}
                      >
                        Cerrar sesión
                      </LrrButton>
                    )}
                  </div>

                  {qrErrorMsg && (
                    <div className={styles.inlineWarn}>
                      <span>{qrErrorMsg}</span>
                    </div>
                  )}

                  {(qrBase64 || pairingCode) && (
                    <div className={styles.qrBox}>
                      {qrBase64 && (
                        <>
                          <Image
                            src={qrBase64}
                            alt="Código QR de WhatsApp"
                            width={240}
                            height={240}
                            unoptimized
                            style={{ borderRadius: '12px', background: '#fff', padding: '8px' }}
                          />
                          <p>
                            Abre WhatsApp en tu celular → <strong>Dispositivos vinculados</strong> →{' '}
                            <strong>Vincular un dispositivo</strong> y escanea este código.
                          </p>
                        </>
                      )}
                      {pairingCode && (
                        <p className={styles.pairingCode}>
                          Código de emparejamiento: <code>{pairingCode}</code>
                        </p>
                      )}
                    </div>
                  )}

                  {connStatus === 'connected' && !qrBase64 && (
                    <div className={styles.connectedBox}>
                      <Smartphone size={28} color="var(--color-success)" />
                      <div>
                        <strong>WhatsApp vinculado y activo</strong>
                        <p>Ya puedes enviar mensajes instantáneos a clientes y sincronizar grupos.</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className={styles.connectedBox}>
                  <ShieldCheck size={26} color="var(--color-primary)" />
                  <div>
                    <strong>
                      {connForm.provider === 'meta_cloud'
                        ? 'Modo Meta Business Cloud API'
                        : 'Modo Asistido activo'}
                    </strong>
                    <p>
                      {connForm.provider === 'meta_cloud'
                        ? 'Guarda tu Phone Number ID y Token arriba, luego presiona Verificar estado.'
                        : 'No requiere servidor externo; abrirá WhatsApp Web/App al enviar mensajes 1-a-1.'}
                    </p>
                  </div>
                </div>
              )}
            </LrrCard>

            <LrrCard padding="20px">
              <h3 className={styles.panelTitle}>Webhook para Mensajes Entrantes</h3>
              <p className={styles.subText} style={{ marginBottom: '10px' }}>
                Configura esta URL en Evolution API (evento <code>MESSAGES_UPSERT</code>) o en Meta
                Business para recibir respuestas de clientes en tu bandeja.
              </p>
              <div className={styles.webhookRow}>
                <code>{webhookUrl}</code>
                <LrrButton
                  size="sm"
                  variant="secondary"
                  leftIcon={copiedWebhook ? <Check size={14} /> : <Copy size={14} />}
                  onClick={copyWebhook}
                >
                  {copiedWebhook ? 'Copiado' : 'Copiar'}
                </LrrButton>
              </div>
            </LrrCard>
          </div>
        </div>
      )}

      {/* Modal Editor de Plantilla */}
      <LrrModal
        isOpen={tplModalOpen}
        onClose={() => setTplModalOpen(false)}
        title={editingTpl ? `Editar: ${editingTpl.name}` : 'Nueva Plantilla WhatsApp'}
        icon={<FileText size={18} />}
        maxWidth="640px"
        footer={
          <>
            <LrrButton variant="secondary" size="sm" onClick={() => setTplModalOpen(false)}>
              Cancelar
            </LrrButton>
            <LrrButton
              type="submit"
              form="wa-template-form"
              size="sm"
              loading={savingTpl}
              leftIcon={<Save size={15} />}
            >
              Guardar Plantilla
            </LrrButton>
          </>
        }
      >
        <form id="wa-template-form" onSubmit={handleSaveTemplate} className={styles.stack}>
          <div className={styles.twoFields}>
            <LrrTextInput
              label="Nombre *"
              required
              value={tplForm.name}
              onChange={(v) => setTplForm({ ...tplForm, name: v })}
              placeholder="Ej: Confirmación de pedido"
            />
            <LrrSelect
              label="Evento disparador"
              searchable={false}
              value={tplForm.event_key}
              onChange={(v) => {
                const opt = WHATSAPP_EVENT_OPTIONS.find((o) => o.value === v)
                setTplForm({
                  ...tplForm,
                  event_key: v,
                  target_type: opt ? opt.targetType : tplForm.target_type,
                })
              }}
              options={WHATSAPP_EVENT_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            />
          </div>

          <div className={styles.twoFields}>
            <LrrSelect
              label="Tipo de destinatario"
              searchable={false}
              value={tplForm.target_type}
              onChange={(v) => setTplForm({ ...tplForm, target_type: v as 'client' | 'group' })}
              options={[
                { value: 'client', label: 'Cliente individual' },
                { value: 'group', label: 'Grupo WhatsApp' },
              ]}
            />
            {tplForm.target_type === 'group' && (
              <LrrSelect
                label="Grupo destino"
                searchable={false}
                placeholder="Seleccionar grupo..."
                value={tplForm.target_group_slug}
                onChange={(v) => setTplForm({ ...tplForm, target_group_slug: v })}
                options={groups.map((g) => ({ value: g.slug, label: `${g.name} (${g.slug})` }))}
              />
            )}
          </div>

          <div>
            <span className="form-label">Insertar variable rápida</span>
            <div className={styles.varChips}>
              {TEMPLATE_VARIABLES.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  className={styles.varChip}
                  onClick={() =>
                    setTplForm((prev) => ({
                      ...prev,
                      body: `${prev.body}${prev.body && !prev.body.endsWith(' ') ? ' ' : ''}{${v.key}}`,
                    }))
                  }
                >
                  + {v.label}
                </button>
              ))}
            </div>
          </div>

          <LrrTextArea
            label="Mensaje de la plantilla *"
            rows={5}
            required
            value={tplForm.body}
            onChange={(v) => setTplForm({ ...tplForm, body: v })}
          />

          {tplForm.body.trim() && (
            <div className={styles.waBubblePreview}>
              <span className={styles.waBubbleLabel}>Vista previa con datos de ejemplo</span>
              <p>{renderWhatsAppTemplate(tplForm.body, sampleVars)}</p>
            </div>
          )}

          <LrrSwitch
            checked={tplForm.auto_send}
            onChange={(checked) => setTplForm({ ...tplForm, auto_send: checked })}
            label="Envío automático cuando ocurra el evento"
          />
        </form>
      </LrrModal>

      {/* Modal Grupo */}
      <LrrModal
        isOpen={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title={editingGroup ? `Editar grupo: ${editingGroup.name}` : 'Nuevo Grupo'}
        icon={<Users size={18} />}
        maxWidth="520px"
        footer={
          <>
            <LrrButton variant="secondary" size="sm" onClick={() => setGroupModalOpen(false)}>
              Cancelar
            </LrrButton>
            <LrrButton
              type="submit"
              form="wa-group-form"
              size="sm"
              loading={savingGroup}
              leftIcon={<Save size={15} />}
            >
              Guardar Grupo
            </LrrButton>
          </>
        }
      >
        <form id="wa-group-form" onSubmit={handleSaveGroup} className={styles.stack}>
          <LrrTextInput
            label="Nombre del grupo *"
            required
            value={groupForm.name}
            onChange={(v) => setGroupForm({ ...groupForm, name: v })}
            placeholder="Ej: Domicilios Bogotá"
          />
          {!editingGroup && (
            <LrrTextInput
              label="Identificador (slug)"
              value={groupForm.slug}
              onChange={(v) => setGroupForm({ ...groupForm, slug: v })}
              placeholder="domicilios_bogota"
            />
          )}
          <LrrSelect
            label="Propósito"
            searchable={false}
            value={groupForm.purpose}
            onChange={(v) => setGroupForm({ ...groupForm, purpose: v })}
            options={[
              { value: 'operacion', label: 'Operación / Domicilios' },
              { value: 'pagos', label: 'Administración / Pagos' },
              { value: 'difusion', label: 'Clientes / Conjuntos' },
            ]}
          />
          <LrrTextInput
            label="JID del grupo (termina en @g.us)"
            value={groupForm.jid}
            onChange={(v) => setGroupForm({ ...groupForm, jid: v })}
            placeholder="1203630...@g.us (o sincroniza desde WhatsApp)"
          />
          <LrrTextArea
            label="Descripción"
            rows={2}
            value={groupForm.description}
            onChange={(v) => setGroupForm({ ...groupForm, description: v })}
          />
        </form>
      </LrrModal>

      {/* Modal Grupos Sincronizados */}
      <LrrModal
        isOpen={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        title="Grupos encontrados en tu WhatsApp"
        subtitle="Asígnalos a un grupo existente de la empresa o créalos directamente"
        icon={<Link2 size={18} />}
        maxWidth="660px"
      >
        {remoteGroups.length === 0 ? (
          <p className={styles.subText}>No se encontraron grupos en la cuenta conectada.</p>
        ) : (
          <div className={styles.remoteList}>
            {remoteGroups.map((rg) => (
              <div key={rg.jid} className={styles.remoteRow}>
                <div className={styles.remoteInfo}>
                  <strong>{rg.name}</strong>
                  <span>
                    {rg.participantsCount} miembros · <code>{rg.jid}</code>
                  </span>
                </div>
                <div className={styles.remoteActions}>
                  {groups.map((lg) => (
                    <LrrButton
                      key={lg.id}
                      size="sm"
                      variant={lg.jid === rg.jid ? 'accent' : 'secondary'}
                      onClick={() => handleAssignRemoteGroup(rg, lg.id)}
                    >
                      {lg.jid === rg.jid ? `✓ ${lg.name}` : `Usar para ${lg.name}`}
                    </LrrButton>
                  ))}
                  <LrrButton
                    size="sm"
                    variant="ghost"
                    leftIcon={<Plus size={13} />}
                    onClick={() => handleAssignRemoteGroup(rg)}
                  >
                    Agregar nuevo
                  </LrrButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </LrrModal>

      <LrrConfirmModal
        isOpen={Boolean(tplToDelete)}
        onClose={() => setTplToDelete(null)}
        onConfirm={handleDeleteTemplate}
        title="Eliminar plantilla"
        message={`¿Seguro que deseas eliminar la plantilla "${tplToDelete?.name}"?`}
        confirmText="Eliminar"
        variant="danger"
      />

      <LrrConfirmModal
        isOpen={Boolean(groupToDelete)}
        onClose={() => setGroupToDelete(null)}
        onConfirm={handleDeleteGroup}
        title="Eliminar grupo"
        message={`¿Seguro que deseas eliminar el grupo "${groupToDelete?.name}"?`}
        confirmText="Eliminar"
        variant="danger"
      />
    </div>
  )
}
