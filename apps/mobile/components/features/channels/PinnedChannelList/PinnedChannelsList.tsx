import useCurrentRavenUser from "@raven/lib/hooks/useCurrentRavenUser"
import { useMemo, useState } from "react"
import { View, TouchableOpacity, StyleSheet } from "react-native"
import { useColorScheme } from "@hooks/useColorScheme"
import { ChannelListItem, DMChannelListItem } from "@raven/types/common/ChannelListItem"
import { ChannelListRow } from "../ChannelList/ChannelListRow"
import ChevronDownIcon from '@assets/icons/ChevronDownIcon.svg'
import ChevronRightIcon from '@assets/icons/ChevronRightIcon.svg'
import { Text } from '@components/nativewindui/Text';
import { Divider } from "@components/layout/Divider"
import DMRow from "../DMList/DMRow"

const PinnedChannelsList = ({ channels, dms }: { channels: ChannelListItem[], dms: DMChannelListItem[] }) => {

    const { myProfile } = useCurrentRavenUser()

    // Filter channels that are pinned from the list of read channels
    const pinnedChannels = useMemo(() => {
        if (myProfile) {
            const pinnedChannelIDs = myProfile.pinned_channels?.map(pin => pin.channel_id)
            return channels.filter(channel => pinnedChannelIDs?.includes(channel.name))
        } else {
            return []
        }
    }, [channels, myProfile])

    // Filter DMs that are pinned
    const pinnedDMs = useMemo(() => {
        if (myProfile) {
            const pinnedChannelIDs = myProfile.pinned_channels?.map(pin => pin.channel_id )
            return dms.filter(dm => pinnedChannelIDs?.includes(dm.name))
        } else {
            return []
        }
    }, [dms, myProfile])

    if (pinnedChannels.length === 0 && pinnedDMs.length === 0) {
        return null
    }

    return (
        <>
            <PinnedChannelListUI channels={pinnedChannels} dms={pinnedDMs} />
            <Divider prominent />
        </>
    )
}

export default PinnedChannelsList

const PinnedChannelListUI = ({ channels, dms }: { channels: ChannelListItem[], dms:DMChannelListItem  }) => {

    const [isExpanded, setIsExpanded] = useState(true)
    const { colors } = useColorScheme()

    const toggleAccordion = () => {
        setIsExpanded((prev) => !prev)
    }

    return (
        <View style={styles.container}>
            <TouchableOpacity onPress={toggleAccordion} style={styles.header} activeOpacity={0.7}>
                <Text style={styles.headerText}>Favourites</Text>
                {isExpanded ? <ChevronDownIcon fill={colors.icon} /> : <ChevronRightIcon fill={colors.icon} />}
            </TouchableOpacity>
            {isExpanded && <>
                {channels.map((channel) => <ChannelListRow key={channel.name} channel={channel} />)}
                {dms.map((dm) => <DMRow key={dm.name} dm={dm} />)}
            </>}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        padding: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 10,
    },
    headerText: {
        fontWeight: '600',
        fontSize: 16,
    }
})