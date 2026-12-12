<script setup lang="ts">
defineProps<{
  modelValue: boolean;
  disabled?: boolean;
  title: string;
  hint: string;
  tone?: "teal" | "orange";
}>();

defineEmits<{
  "update:modelValue": [value: boolean];
}>();
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :disabled="disabled"
    class="group flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition duration-200 disabled:cursor-not-allowed disabled:opacity-50"
    :class="
      modelValue
        ? tone === 'orange'
          ? 'border-orange-300 bg-gradient-to-r from-orange-50 to-amber-50 shadow-[0_0_0_3px_rgba(232,93,4,0.1)]'
          : 'border-teal-300 bg-gradient-to-r from-teal-50 to-cyan-50 shadow-[0_0_0_3px_rgba(13,115,119,0.1)]'
        : 'border-stone-200/90 bg-white/85 hover:border-stone-300 hover:bg-white'
    "
    @click="$emit('update:modelValue', !modelValue)"
  >
    <span
      class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm transition"
      :class="
        modelValue
          ? tone === 'orange'
            ? 'bg-orange-500 text-white shadow-sm'
            : 'bg-teal-700 text-white shadow-sm'
          : 'bg-stone-100 text-stone-500 group-hover:bg-stone-200/80'
      "
    >
      <slot name="icon" />
    </span>

    <span class="min-w-0 flex-1">
      <span
        class="block truncate text-xs font-semibold leading-tight"
        :class="modelValue ? (tone === 'orange' ? 'text-orange-900' : 'text-teal-900') : 'text-stone-700'"
      >
        {{ title }}
      </span>
      <span class="mt-0.5 block truncate text-[10px] leading-tight text-stone-500">
        {{ hint }}
      </span>
    </span>

    <span
      class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition duration-300"
      :class="
        modelValue
          ? tone === 'orange'
            ? 'bg-orange-500'
            : 'bg-teal-700'
          : 'bg-stone-200'
      "
    >
      <span
        class="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition duration-300"
        :class="modelValue ? 'translate-x-4' : 'translate-x-0'"
      />
    </span>
  </button>
</template>
