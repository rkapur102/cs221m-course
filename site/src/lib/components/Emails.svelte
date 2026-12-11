<script lang="ts">
	import { staffEmails } from '../course';
</script>

<!-- The staff's addresses as a list in running text ("a, b, and c"), each a mail link. One list for the whole
     site (footer, Staff, Logistics), so they never drift apart. -->
{#each staffEmails as e, i}<a href="mailto:{e}">{e}</a>{i < staffEmails.length - 2 ? ', ' : i === staffEmails.length - 2 ? ', and ' : ''}{/each}
