import * as Network from 'expo-network';

/**
 * Ist das Handy gerade online? Weiß das System es nicht sicher, gilt es als online, damit
 * niemand ohne Grund ausgesperrt wird.
 */
export async function istOnline(): Promise<boolean> {
  try {
    const stand = await Network.getNetworkStateAsync();
    if (stand.isConnected === false) return false;
    return stand.isInternetReachable !== false;
  } catch {
    return true;
  }
}
